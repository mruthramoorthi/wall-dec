"""
Wall-Dec Enterprise ERP AI Brain - LoRA Fine-Tuning Script
Target Models: meta-llama/Llama-3.2-3B-Instruct or Qwen/Qwen2.5-3B-Instruct
Frameworks: Hugging Face transformers, peft, trl (SFTTrainer), bitsandbytes
"""

import os
import torch
from datasets import load_dataset
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
)
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from trl import SFTTrainer, SFTConfig

# 1. Configuration
MODEL_ID = os.getenv("BASE_MODEL", "Qwen/Qwen2.5-3B-Instruct")
OUTPUT_DIR = "./lora_adapter"
DATASET_PATH = "./dataset"

has_cuda = torch.cuda.is_available()
print(f"Device Configuration: CUDA Available = {has_cuda}")
if not has_cuda:
    print("=" * 60)
    print("NOTE: Running on CPU. Training will proceed using CPU AdamW.")
    print("For high-speed training (15 mins), run on a GPU (e.g. Google Colab T4).")
    print("=" * 60)

print(f"Loading Base Model: {MODEL_ID}...")

# 2. Quantization / Model Loading Config
if has_cuda:
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
        bnb_4bit_use_double_quant=True
    )
    model = AutoModelForCausalLM.from_pretrained(
        MODEL_ID,
        quantization_config=bnb_config,
        torch_dtype=torch.bfloat16 if (torch.cuda.is_available() and torch.cuda.is_bf16_supported()) else torch.float16,
        device_map="auto",
        trust_remote_code=True
    )
    model = prepare_model_for_kbit_training(model)
else:
    # CPU fallback
    model = AutoModelForCausalLM.from_pretrained(
        MODEL_ID,
        device_map="cpu",
        torch_dtype=torch.float32,
        trust_remote_code=True
    )

# 3. Load Tokenizer
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, trust_remote_code=True)
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token

# 4. LoRA Configuration
peft_config = LoraConfig(
    r=16,                         # Rank
    lora_alpha=32,                # Scaling
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    lora_dropout=0.05,
    bias="none",
    task_type="CAUSAL_LM"
)
model = get_peft_model(model, peft_config)
model.print_trainable_parameters()

# 5. Load Dataset
data_files = {
    "train": os.path.join(DATASET_PATH, "train.jsonl"),
    "validation": os.path.join(DATASET_PATH, "val.jsonl")
}
dataset = load_dataset("json", data_files=data_files)

def format_chatml(example):
    text = tokenizer.apply_chat_template(example["messages"], tokenize=False)
    return {"text": text}

formatted_train = dataset["train"].map(format_chatml)
formatted_val = dataset["validation"].map(format_chatml)

# 6. SFT Training Configuration (Compatible with latest transformers & TRL)
training_args = SFTConfig(
    output_dir=OUTPUT_DIR,
    dataset_text_field="text",
    max_length=2048,
    per_device_train_batch_size=1 if not has_cuda else 2,
    gradient_accumulation_steps=8 if not has_cuda else 4,
    learning_rate=2e-4,
    lr_scheduler_type="cosine",
    logging_steps=10,
    num_train_epochs=3,
    eval_strategy="epoch",
    save_strategy="epoch",
    optim="adamw_torch" if not has_cuda else "paged_adamw_8bit",
    fp16=False,
    bf16=False,
    use_cpu=not has_cuda,
    max_grad_norm=0.3,
    warmup_ratio=0.03,
    report_to="none"
)

# 7. SFT Trainer
trainer = SFTTrainer(
    model=model,
    train_dataset=formatted_train,
    eval_dataset=formatted_val,
    processing_class=tokenizer,
    args=training_args
)

print("Starting LoRA fine-tuning...")
trainer.train()

# 8. Save Trained LoRA Adapter
print(f"Saving LoRA Adapter to {OUTPUT_DIR}...")
trainer.model.save_pretrained(OUTPUT_DIR)
tokenizer.save_pretrained(OUTPUT_DIR)
print("LoRA training complete!")

"""
Wall-Dec ERP AI Brain - Merge LoRA Adapter with Base Model
Prepares weights for GGUF conversion and Ollama local deployment.
"""

import os
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import PeftModel

BASE_MODEL = os.getenv("BASE_MODEL", "Qwen/Qwen2.5-3B-Instruct")
LORA_DIR = "./lora_adapter"
MERGED_DIR = "./merged_model"

print(f"Loading Base Model: {BASE_MODEL}...")
base_model = AutoModelForCausalLM.from_pretrained(
    BASE_MODEL,
    torch_dtype=torch.float16,
    device_map="cpu",
    trust_remote_code=True
)

tokenizer = AutoTokenizer.from_pretrained(LORA_DIR)

print(f"Applying LoRA adapter from {LORA_DIR}...")
model = PeftModel.from_pretrained(base_model, LORA_DIR)

print("Merging LoRA weights with base model...")
merged_model = model.merge_and_unload()

print(f"Saving fully merged model to {MERGED_DIR}...")
merged_model.save_pretrained(MERGED_DIR)
tokenizer.save_pretrained(MERGED_DIR)

print("Model successfully merged! Ready for GGUF conversion via llama.cpp.")

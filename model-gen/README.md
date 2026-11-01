# Model-Gen: Wall-Dec Enterprise ERP AI Brain

Custom fine-tuning project to train, merge, quantize, and serve a 3B parameter model specialized in Wall-Dec ERP architecture, business workflows, field validations, role permissions, and test simulations.

---

## 📁 Project Structure

```
model-gen/
├── dataset/
│   ├── train.jsonl             # 892 training pairs (ChatML format)
│   ├── val.jsonl               # 100 validation pairs (ChatML format)
│   ├── train_alpaca.jsonl      # 892 training pairs (Alpaca format)
│   └── dataset_metadata.json   # Breakdown of all 992 dataset instructions
├── requirements.txt            # Python dependencies (PyTorch, PEFT, TRL, etc.)
├── train_lora.py               # QLoRA 4-bit fine-tuning script
├── export_to_ollama.py         # Merges LoRA adapter back into base model
├── Modelfile                   # Ollama model definition & system prompt
└── README.md                   # Step-by-step implementation guide
```

---

## 🎯 Target Models
- `Qwen/Qwen2.5-3B-Instruct` (Default, open-weights, already downloaded)
- `meta-llama/Llama-3.2-3B-Instruct` (Requires Hugging Face token/login)

---

## 🚀 Step-by-Step Execution Plan

### Step 1: Create & Activate Virtual Environment
```bash
# 1. Activate the virtual environment
source .venv/bin/activate

# 2. Upgrade pip and install dependencies (already done)
pip install -r requirements.txt
```

### Step 2: Run LoRA Fine-Tuning
```bash
# With .venv activated (uses cached Qwen 2.5 3B automatically):
python train_lora.py

# Or directly without activating:
.venv/bin/python train_lora.py
```
Output: Generates the adapter in `./lora_adapter/`.

### Step 3: Merge Weights
```bash
python3 export_to_ollama.py
```
Output: Merges the LoRA weights into base weights and outputs to `./merged_model/`.

### Step 4: Convert to GGUF using llama.cpp
```bash
git clone https://github.com/ggerganov/llama.cpp.git
cd llama.cpp
pip install -r requirements.txt
python3 convert_hf_to_gguf.py ../merged_model --outfile ../wall_dec_brain_q4.gguf --outtype q8_0
cd ..
```

### Step 5: Import into Ollama
```bash
ollama create wall-dec-brain:3b -f Modelfile
```

### Step 6: Test Locally
```bash
ollama run wall-dec-brain:3b "What are the required fields and regex format for Product Catalog?"
```

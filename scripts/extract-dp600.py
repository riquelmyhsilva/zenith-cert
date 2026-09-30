# scripts/extract-dp600.py
#
# Script de extração e estruturação das 222 questões da certificação DP-600 a partir do PDF.
# Gera o arquivo final dp600-questions.json rigorosamente compatível com @zenith-cert/shared.

import json
import re
import os
import sys

RAW_PATH = "/tmp/dp600_raw.json"

if not os.path.exists(RAW_PATH):
    print(f"[ERRO] {RAW_PATH} não encontrado. Gere-o primeiro.")
    sys.exit(1)

with open(RAW_PATH, "r", encoding="utf-8") as f:
    raw_data = json.load(f)

print(f"Lidas {len(raw_data)} questões brutas de {RAW_PATH}.")

# Mapeamento de Tópicos Oficiais DP-600
TOPIC_PLAN = "Plan, implement, and manage a solution for data analytics"
TOPIC_PREPARE = "Prepare and serve data"
TOPIC_SEMANTIC = "Implement and manage semantic models"
TOPIC_EXPLORE = "Explore and analyze data"

def classify_topic(text: str) -> str:
    t = text.lower()
    score_semantic = 0
    score_prepare = 0
    score_plan = 0
    score_explore = 0
    
    # 1. Semantic Models
    for kw in ['dax', 'semantic model', 'star schema', 'dimension table', 'fact table', 
               'calculated column', 'measure', 'tabular editor', 'performance analyzer', 
               'vertipaq', 'xmla', 'calculate(', 'summarize(', 'import mode', 'direct lake', 
               'relationship', 'cardinality', 'cross-filter', 'ols', 'userelationship']:
        if kw in t:
            score_semantic += 3

    # 2. Prepare & Serve Data
    for kw in ['dataflow', 'power query', 'query folding', 'nativequery', 'pipeline', 
               'copy activity', 'lakehouse', 'warehouse', 'delta table', 'pyspark', 
               'spark.', 'vacuum', 'optimize', 'scd', 'slowly changing', 'medallion', 
               'bronze', 'silver', 'gold', 'shortcut', 'v-order', 'merge into', 
               'create table as', 'parquet', 'stored procedure']:
        if kw in t:
            score_prepare += 3

    # 3. Plan & Manage
    for kw in ['workspace', 'capacity', 'tenant settings', 'domain', 'subdomain', 
               'deployment pipeline', 'git', 'devops', 'branch', 'contributor role', 
               'viewer role', 'member role', 'admin role', 'license', 'purview', 
               'fabric admin', 'endorsement', 'certified', 'promoted']:
        if kw in t:
            score_plan += 3

    # 4. Explore & Analyze Data
    for kw in ['kql', 'kusto', 'eventstream', 'eventhouse', 'real-time analytics', 
               'row_number()', 'rank()', 'dense_rank()', 'rollup', 'cube', 
               'grouping sets', 'report visual', 'dashboard', 'power bi report', 
               'render', 'visualize']:
        if kw in t:
            score_explore += 3

    # Default fallback weighting
    scores = [
        (score_prepare, TOPIC_PREPARE),
        (score_semantic, TOPIC_SEMANTIC),
        (score_plan, TOPIC_PLAN),
        (score_explore, TOPIC_EXPLORE)
    ]
    scores.sort(key=lambda x: x[0], reverse=True)
    return scores[0][1]


# Listas de IDs conhecidos
HOTSPOT_IDS = set([2, 5, 6, 7, 11, 12, 23, 31, 34, 39, 41, 45, 50, 52, 53, 61, 65, 67, 68, 72, 74, 75, 82, 90, 97, 99, 102, 110, 112, 115, 117, 121, 123, 133, 136, 140, 145, 146, 149, 150, 157, 158, 159, 161, 162, 168, 169, 171, 174, 177, 178, 179, 183, 185, 191, 198, 203, 209, 211, 212, 219, 220])
DRAG_IDS = set([18, 47, 48, 70, 71, 78, 88, 93, 116, 139, 167, 172, 175, 184, 186, 197, 199, 202, 205])
YES_NO_IDS = set([12, 39, 41, 45, 112, 117, 123, 136, 140, 146, 157, 161, 211, 219])

print(f"Configurados: {len(DRAG_IDS)} DragDrop, {len(YES_NO_IDS)} YesNoGrid, {len(HOTSPOT_IDS - YES_NO_IDS)} Dropdown, {222 - len(HOTSPOT_IDS) - len(DRAG_IDS)} StandardChoice.")

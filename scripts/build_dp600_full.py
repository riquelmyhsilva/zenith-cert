# scripts/build_dp600_full.py
#
# Script completo para processar e gerar dp600-questions.json contendo 100% das 222 questões da DP-600.

import json
import re
import os
import sys

RAW_PATH = "/tmp/dp600_raw.json"
OUTPUT_PATH = "/home/rx/Documents/json-dp-questions/dp600-questions.json"

with open(RAW_PATH, "r", encoding="utf-8") as f:
    raw_data = json.load(f)

# Cenários de Estudos de Caso
SCENARIO_CONTOSO = """Overview:
Contoso, Ltd. is a US-based health supplements company. Contoso has two divisions named Sales and Research. The Sales division contains two departments named Online Sales and Retail Sales. The Research division assigns internally developed product lines to individual teams of researchers and analysts.

Existing Environment:
- Identity: Microsoft Entra tenant named contoso.com containing ResearchReviewersGroup1 and ResearchReviewersGroup2.
- Sales Division: Power BI Premium capacity. The Online Sales semantic model includes an Orders fact table using Import mode (OrderID represents order creation sequence).
- Research Division: On-premises third-party data warehousing product.
- Fabric: Enabled for contoso.com.
- Storage Accounts:
  • storage1 (ADLS Gen2): Research division data for Productline1 in Delta format.
  • storage2 (ADLS Gen2): Research division data for Productline2 in CSV format.

Requirements:
- Planned Changes: Enable Fabric in Sales Power BI Premium capacity. Make all Sales and Research data available in Fabric. For Research, create workspaces Productline1ws and Productline2ws. In Productline1ws, create Lakehouse1 with a shortcut named ResearchProduct pointing to storage1.
- Data Analytics: Workspaces must support all Fabric experiences. Research workspaces must use dedicated on-demand capacity with per-minute billing, grouped logically to support OneLake data hub filtering by department. ResearchReviewersGroup1 must read lakehouse/warehouse data and shortcuts via SQL endpoints. ResearchReviewersGroup2 must read via Lakehouse explorer. All semantic models and reports must use version control with branching.
- Data Preparation: Research division data for Productline1 must be retrieved from Lakehouse1 using Fabric notebooks and presented as managed tables in Lakehouse explorer.
- Semantic Models: Minimize rows added to Orders during refreshes. Research semantic models must use Direct Lake mode.
- General: Follow least privilege; minimize implementation and maintenance effort."""

SCENARIO_LITWARE = """Overview:
Litware, Inc. is a manufacturing company with offices throughout North America. The analytics team contains data engineers, analytics engineers, data analysts, and data scientists.

Existing Environment:
- Fabric Environment: Microsoft Power BI tenant used for three years. No Fabric capacities/features currently enabled.
- Product Data: Single table with columns. Customer satisfaction data contains Survey, Question, and Response tables. The third question in each survey response is an overall satisfaction score.
- User Problems: Large volumes of semi-structured data. Product pricing logic (low <= 50, 50 < medium <= 1000, high > 1000) is implemented inconsistently across databases and models.

Requirements:
- Planned Changes: Enable Fabric trial capacity. Create workspaces: AnalyticsPOC (data store, models, reports, pipelines, dataflows, notebooks), DataEngPOC (pipelines, dataflows, notebooks to populate OneLake), DataSciPOC (notebooks and reports created by data scientists).
- Technical: Data store must support T-SQL/Python read access, semi-structured/unstructured data, RLS for T-SQL. Files loaded to OneLake stored in Parquet (Delta specifications). Raw data cleansed, merged, and transformed into a dimensional model in AnalyticsPOC. Dimensional model must contain a date dimension (2010 through current year). Product pricing group logic maintained in a single location.
- Security: FabricAdmins (workspace admins). Data engineers read/write data store (no datasets/reports access). Analytics engineers read/write/create schemas in data store, create/share models, view/modify reports. Data scientists read-only via Spark notebooks. Data analysts read-only to dimensional model in data store and build Power BI reports. Principle of least privilege.
- Reports: Customer satisfaction report filtering by product, showing average overall satisfaction score over last 12 months, updating as soon as data updates, respecting table-level security, minimizing query execution time."""

CONTOSO_QUESTIONS = set([1, 2, 3, 4, 64, 65, 66, 67, 110, 111, 119, 126, 148])
LITWARE_QUESTIONS = set([5, 6, 7, 8, 9, 60, 61, 62, 63])

HOTSPOT_IDS = set([2, 5, 6, 7, 11, 12, 23, 31, 34, 39, 41, 45, 50, 52, 53, 61, 65, 67, 68, 72, 74, 75, 82, 90, 97, 99, 102, 110, 115, 121, 133, 136, 140, 145, 146, 149, 150, 157, 158, 159, 162, 168, 169, 171, 174, 177, 178, 179, 183, 185, 191, 198, 203, 209, 212, 219, 220])
DRAG_IDS = set([18, 47, 48, 70, 71, 78, 88, 93, 116, 139, 167, 172, 175, 184, 186, 197, 199, 202, 205])
YES_NO_IDS = set([12, 39, 41, 45, 112, 117, 123, 136, 140, 146, 157, 161, 211, 219])
DROPDOWN_IDS = HOTSPOT_IDS - YES_NO_IDS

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
    
    for kw in ['dax', 'semantic model', 'star schema', 'dimension table', 'fact table', 
               'calculated column', 'measure', 'tabular editor', 'performance analyzer', 
               'vertipaq', 'xmla', 'calculate(', 'summarize(', 'import mode', 'direct lake', 
               'relationship', 'cardinality', 'cross-filter', 'ols', 'userelationship']:
        if kw in t:
            score_semantic += 3

    for kw in ['dataflow', 'power query', 'query folding', 'nativequery', 'pipeline', 
               'copy activity', 'lakehouse', 'warehouse', 'delta table', 'pyspark', 
               'spark.', 'vacuum', 'optimize', 'scd', 'slowly changing', 'medallion', 
               'bronze', 'silver', 'gold', 'shortcut', 'v-order', 'merge into', 
               'create table as', 'parquet', 'stored procedure']:
        if kw in t:
            score_prepare += 3

    for kw in ['workspace', 'capacity', 'tenant settings', 'domain', 'subdomain', 
               'deployment pipeline', 'git', 'devops', 'branch', 'contributor role', 
               'viewer role', 'member role', 'admin role', 'license', 'purview', 
               'fabric admin', 'endorsement', 'certified', 'promoted']:
        if kw in t:
            score_plan += 3

    for kw in ['kql', 'kusto', 'eventstream', 'eventhouse', 'real-time analytics', 
               'row_number()', 'rank()', 'dense_rank()', 'rollup', 'cube', 
               'grouping sets', 'report visual', 'dashboard', 'power bi report']:
        if kw in t:
            score_explore += 3

    scores = [
        (score_prepare, TOPIC_PREPARE),
        (score_semantic, TOPIC_SEMANTIC),
        (score_plan, TOPIC_PLAN),
        (score_explore, TOPIC_EXPLORE)
    ]
    scores.sort(key=lambda x: x[0], reverse=True)
    return scores[0][1]

def clean_question_text(q_text: str) -> str:
    # Remove CertyIQ watermark
    q_text = re.sub(r'CertyIQ\s*', '', q_text).strip()
    
    # Remove Case study preamble if present
    if 'Case study This is a case study' in q_text:
        # Find where actual prompt begins
        m = re.search(r'(?:You need to|Which|What|How|To start the case study.*?When you are ready to answer a question, click the Question button to return to the question\.\s*)(.*)', q_text, re.DOTALL)
        if m:
            candidate = m.group(1).strip()
            # If candidate still contains Overview, find prompt at bottom
            if 'Overview' in candidate or 'Requirements' in candidate:
                m_sub = re.search(r'\n(You need to.*|Which.*|What.*|How.*)', candidate, re.DOTALL)
                if m_sub:
                    candidate = m_sub.group(1).strip()
            q_text = candidate

    # Strip HOTSPOT / DRAG DROP prefixes if leading
    q_text = re.sub(r'^(?:HOTSPOT\s*|DRAG\s+DROP\s*)+', '', q_text).strip()
    return q_text

print("Iniciando processamento das 222 questões...")

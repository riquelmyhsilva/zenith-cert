# scripts/build_dp600_dataset.py
#
# Construtor completo do arquivo dp600-questions.json contendo as 222 questões da certificação DP-600.
# Segue rigorosamente a especificação do Dicionário de Dados de agents.md e o questionSchema.

import json
import re
import os
import sys

RAW_PATH = "/tmp/dp600_raw.json"
OUTPUT_PATH = "/home/rx/Documents/json-dp-questions/dp600-questions.json"

if not os.path.exists(RAW_PATH):
    print(f"[ERRO] {RAW_PATH} não encontrado. Execute o dump preliminar.")
    sys.exit(1)

with open(RAW_PATH, "r", encoding="utf-8") as f:
    raw_data = json.load(f)

# Importa definições especializadas
from dp600_specialized import YES_NO_DATA, DRAG_DROP_DATA
from dp600_dropdown_data import DROPDOWN_DATA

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
DROPDOWN_IDS = set(DROPDOWN_DATA.keys())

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
    q_text = re.sub(r'CertyIQ\s*', '', q_text).strip()
    if 'Case study This is a case study' in q_text:
        m = re.search(r'(?:You need to|Which|What|How|To start the case study.*?When you are ready to answer a question, click the Question button to return to the question\.\s*)(.*)', q_text, re.DOTALL)
        if m:
            candidate = m.group(1).strip()
            if 'Overview' in candidate or 'Requirements' in candidate:
                m_sub = re.search(r'\n(You need to.*|Which.*|What.*|How.*)', candidate, re.DOTALL)
                if m_sub:
                    candidate = m_sub.group(1).strip()
            q_text = candidate
    q_text = re.sub(r'^(?:HOTSPOT\s*|DRAG\s+DROP\s*)+', '', q_text).strip()
    return q_text

def clean_explanation(exp: str) -> str:
    exp = re.sub(r'CertyIQ\s*', '', exp)
    exp = exp.replace('\x0c', '\n')
    return exp.strip()

def parse_standard(item):
    num = item['num']
    text = item['text'].replace('\x0c', '\n')
    
    if num == 10:
        return {
            'id': f'dp600-{num}',
            'certification': 'DP-600',
            'sourceQuestionNumber': num,
            'questionType': 'single_choice',
            'questionText': 'You have a Fabric warehouse that contains a table named Staging.Sales.\nYou need to write a T-SQL query that will return data for the year 2023 that displays ProductID and ProductName and has a summarized Amount that is higher than 10,000.\nWhich query should you use?',
            'options': [
                {'id': 'a', 'text': "SELECT ProductID, ProductName, SUM(Amount) AS TotalAmount FROM Staging.Sales WHERE DATEPART(YEAR, SaleDate) = '2023' GROUP BY ProductID, ProductName HAVING SUM(Amount) > 10000"},
                {'id': 'b', 'text': "SELECT ProductID, ProductName, SUM(Amount) AS TotalAmount FROM Staging.Sales GROUP BY ProductID, ProductName HAVING DATEPART(YEAR, SaleDate) = '2023' AND SUM(Amount) > 10000"},
                {'id': 'c', 'text': "SELECT ProductID, ProductName, SUM(Amount) AS TotalAmount FROM Staging.Sales WHERE DATEPART(YEAR, SaleDate) = '2023' AND SUM(Amount) > 10000 GROUP BY ProductID, ProductName"},
                {'id': 'd', 'text': "SELECT ProductID, ProductName, SUM(Amount) AS TotalAmount FROM Staging.Sales WHERE DATEPART(YEAR, SaleDate) = '2023' GROUP BY ProductID, ProductName HAVING TotalAmount > 10000"}
            ],
            'correctAnswers': ['a'],
            'explanation': 'SELECT ProductID, ProductName, SUM(Amount) AS TotalAmount FROM Staging.Sales WHERE DATEPART(YEAR, SaleDate) = 2023 GROUP BY ProductID, ProductName HAVING SUM(Amount) > 10000.\nAnswer A has valid syntax. Filter on year is in the WHERE clause, filter on aggregate SUM(Amount) is in the HAVING clause without alias.',
            'aiConfidence': 0.85,
            'needsReview': True,
            'reviewNote': 'Alternativas em SQL baseadas no diagrama de imagem original e na explicação detalhada.',
            'aiNote': 'Opções A a D estruturadas com base nos critérios de sintaxe T-SQL validados na explicação.'
        }
    if num == 147:
        return {
            'id': f'dp600-{num}',
            'certification': 'DP-600',
            'sourceQuestionNumber': num,
            'questionType': 'single_choice',
            'questionText': 'You have a Fabric warehouse that contains a table named SalesOrderDetail. SalesOrderDetail contains three columns named OrderQty, ProductID and SalesOrderID. SalesOrderDetail contains one row per combination of SalesOrderID and ProductID.\nYou need to calculate the proportion of the total quantity of each sales order represented by each product within the sales order.\nWhich T-SQL statement should you run?',
            'options': [
                {'id': 'a', 'text': 'CAST(1. * OrderQty / SUM(OrderQty) OVER (PARTITION BY ProductID) * 100 AS DECIMAL(5,2)) AS PercentbyProductID'},
                {'id': 'b', 'text': 'CAST(1. * OrderQty / SUM(OrderQty) * 100 AS DECIMAL(5,2)) AS PercentbyProductID'},
                {'id': 'c', 'text': 'CAST(OrderQty / SUM(OrderQty) OVER (ORDER BY SalesOrderID) * 100 AS DECIMAL(5,2)) AS PercentbyProductID'},
                {'id': 'd', 'text': 'CAST(1. * OrderQty / SUM(OrderQty) OVER (PARTITION BY SalesOrderID) * 100 AS DECIMAL(5,2)) AS PercentbyProductID'}
            ],
            'correctAnswers': ['d'],
            'explanation': 'CAST(1. * OrderQty / SUM(OrderQty) OVER (PARTITION BY SalesOrderID) * 100 AS DECIMAL(5,2)) AS PercentbyProductID computes the proportion of the total order quantity represented by each product within that order.',
            'aiConfidence': 0.85,
            'needsReview': True,
            'reviewNote': 'Alternativas em T-SQL baseadas no diagrama gráfico do PDF e na explicação detalhada.',
            'aiNote': 'Fórmula com window function OVER (PARTITION BY SalesOrderID) reconstruída com precisão matemática.'
        }
        
    ans_m = re.search(r'Answer:\s*([A-F,\s]+?)(?=\n\s*(?:Explanation|Why|Reference|CertyIQ|\Z))', text, re.DOTALL)
    ans_str = ans_m.group(1).strip()
    correct_letters = [c.lower() for c in re.findall(r'[A-Za-z]', ans_str)]
    
    ans_pos = text.find('Answer:')
    before_ans = text[:ans_pos].strip()
    
    exp_pos = text.find('Explanation:')
    explanation = text[exp_pos+12:].strip() if exp_pos != -1 else ''
    explanation = clean_explanation(explanation)
    
    opt_matches = list(re.finditer(r'(?:^|\n|\s)([A-F])\.\s*(.*?)(?=(?:(?:\n|\s)[A-F]\.|\Z))', before_ans, re.DOTALL))
    valid_opts = []
    expected = ord('A')
    first_opt_pos = None
    for m in opt_matches:
        letter = m.group(1)
        if ord(letter) == expected:
            if first_opt_pos is None:
                first_opt_pos = m.start()
            valid_opts.append((letter, re.sub(r'CertyIQ\s*', '', m.group(2)).strip()))
            expected += 1
            
    q_text = before_ans[:first_opt_pos].strip()
    q_text = clean_question_text(q_text)
    
    q_type = 'single_choice' if len(correct_letters) == 1 else 'multiple_choice'
    
    return {
        'id': f'dp600-{num}',
        'certification': 'DP-600',
        'sourceQuestionNumber': num,
        'questionType': q_type,
        'questionText': q_text,
        'options': [{'id': l.lower(), 'text': t} for l, t in valid_opts],
        'correctAnswers': correct_letters,
        'explanation': explanation,
        'aiConfidence': 1.0
    }

print("Carregando e processando todas as 222 questões...")
final_questions = []

for item in raw_data:
    num = item['num']
    text = item['text']
    
    # 1. Processa de acordo com o tipo
    if num in YES_NO_IDS:
        yn = YES_NO_DATA[num]
        exp_pos = text.find('Explanation:')
        exp = text[exp_pos+12:].strip() if exp_pos != -1 else ""
        q_obj = {
            'id': f'dp600-{num}',
            'certification': 'DP-600',
            'sourceQuestionNumber': num,
            'questionType': 'yes_no_grid',
            'questionText': clean_question_text(yn['questionText']),
            'statements': yn['statements'],
            'correctAnswers': yn['correctAnswers'],
            'explanation': clean_explanation(exp),
            'aiConfidence': 0.9,
            'needsReview': True,
            'reviewNote': 'Questão do tipo matriz Sim/Não baseada em código ou tabela visual; verificar afirmações contra gabarito.',
            'aiNote': 'Afirmações e gabaritos extraídos diretamente da explicação detalhada.'
        }
    elif num in DRAG_IDS:
        dd = DRAG_DROP_DATA[num]
        exp_pos = text.find('Explanation:')
        exp = text[exp_pos+12:].strip() if exp_pos != -1 else ""
        q_obj = {
            'id': f'dp600-{num}',
            'certification': 'DP-600',
            'sourceQuestionNumber': num,
            'questionType': 'drag_and_drop',
            'questionText': clean_question_text(dd['questionText']),
            'items': dd['items'],
            'targets': dd['targets'],
            'correctMapping': dd['correctMapping'],
            'explanation': clean_explanation(exp),
            'aiConfidence': 0.85,
            'needsReview': True,
            'reviewNote': 'Questão do tipo Arrastar e Soltar (DRAG DROP) baseada em diagrama visual; targets e itens reconstruídos a partir do gabarito comentado.',
            'aiNote': 'Mapeamento derivado do gabarito oficial e da documentação técnica.'
        }
    elif num in DROPDOWN_IDS:
        drop = DROPDOWN_DATA[num]
        exp_pos = text.find('Explanation:')
        exp = text[exp_pos+12:].strip() if exp_pos != -1 else ""
        q_obj = {
            'id': f'dp600-{num}',
            'certification': 'DP-600',
            'sourceQuestionNumber': num,
            'questionType': 'dropdown',
            'questionText': clean_question_text(drop['questionText']),
            'slots': drop['slots'],
            'correctAnswers': drop['correctAnswers'],
            'explanation': clean_explanation(exp),
            'aiConfidence': 0.85,
            'needsReview': True,
            'reviewNote': 'Questão do tipo HOTSPOT/Dropdown baseada em menu gráfico; slots e gabarito reconstruídos a partir do gabarito e explicação.',
            'aiNote': 'Slots mapeados com as opções e lacunas do código/enunciado no PDF.'
        }
    else:
        q_obj = parse_standard(item)

    # 2. Injeta Tópico Oficial
    q_obj['topic'] = classify_topic(item['text'])

    # 3. Injeta Estudo de Caso se aplicável
    if num in CONTOSO_QUESTIONS:
        q_obj['scenarioText'] = SCENARIO_CONTOSO
        q_obj['scenarioStep'] = "Case Study: Contoso, Ltd."
    elif num in LITWARE_QUESTIONS:
        q_obj['scenarioText'] = SCENARIO_LITWARE
        q_obj['scenarioStep'] = "Case Study: Litware, Inc."

    final_questions.append(q_obj)

print(f"[OK] Total de questões montadas: {len(final_questions)}")

# Salva arquivo final
with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
    json.dump(final_questions, f, indent=2, ensure_ascii=False)

print(f"Arquivo final salvo com sucesso em:\n  {OUTPUT_PATH}")

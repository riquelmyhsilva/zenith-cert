# scripts/dp600_dropdown_data.py
# Definições estruturadas das 48 questões do tipo Dropdown (Hotspot) para DP-600.

DROPDOWN_DATA = {
    2: {
        "questionText": "You need to recommend a solution to group the Research division workspaces.\nWhat should you include in the recommendation? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Domain", "Capacity", "Tenant", "OneLake data hub"]},
            {"id": "slot2", "options": ["Fabric Admin Portal", "Microsoft Entra admin center", "Power BI Desktop", "OneLake data hub"]}
        ],
        "correctAnswers": {"slot1": "Domain", "slot2": "Fabric Admin Portal"}
    },
    5: {
        "questionText": "You need to configure sharing permissions for the data store in the AnalyticsPOC workspace. The solution must meet the security requirements.\nWhich additional permissions should you assign when you share the data store? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Read all Apache Spark", "Build Reports on the default dataset", "Read All SQL analytics Endpoints data", "None"]},
            {"id": "slot2", "options": ["Build Reports on the default dataset", "Read all Apache Spark", "Read All SQL analytics Endpoints data", "None"]},
            {"id": "slot3", "options": ["Read All SQL analytics Endpoints data", "Read all Apache Spark", "Build Reports on the default dataset", "None"]}
        ],
        "correctAnswers": {
            "slot1": "Read all Apache Spark",
            "slot2": "Build Reports on the default dataset",
            "slot3": "Read All SQL analytics Endpoints data"
        }
    },
    6: {
        "questionText": "You need to create a DAX measure to calculate the average overall satisfaction score.\nHow should you complete the DAX code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["AVERAGE(Survey[Response Value])", "AVERAGEA('Question'[Question Text])", "AVERAGEX(VALUES('Survey'[Customer Key]), [Score])"]},
            {"id": "slot2", "options": ["Period", "LastCurrentDate", "NumberOfMonths"]}
        ],
        "correctAnswers": {
            "slot1": "AVERAGE(Survey[Response Value])",
            "slot2": "Period"
        }
    },
    7: {
        "questionText": "You need to resolve the issue with the pricing group classification.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["VIEW", "TABLE", "FUNCTION"]},
            {"id": "slot2", "options": ["CASE", "IIF", "CHOOSE"]},
            {"id": "slot3", "options": ["WHEN ListPrice BETWEEN 50 AND 1000 THEN 'medium'", "WHEN ListPrice > 50 AND ListPrice < 1000 THEN 'medium'", "WHEN ListPrice >= 50 AND ListPrice <= 1000 THEN 'medium'"]}
        ],
        "correctAnswers": {
            "slot1": "VIEW",
            "slot2": "CASE",
            "slot3": "WHEN ListPrice BETWEEN 50 AND 1000 THEN 'medium'"
        }
    },
    11: {
        "questionText": "You need to write a T-SQL query that returns the customer ID, name, postal code, and the last updated time of the most recent row for each customer ID.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["ROW_NUMBER()", "RANK()", "DENSE_RANK()", "NTILE(1)"]},
            {"id": "slot2", "options": ["PARTITION BY CustomerID", "ORDER BY CustomerID", "GROUP BY CustomerID"]}
        ],
        "correctAnswers": {
            "slot1": "ROW_NUMBER()",
            "slot2": "PARTITION BY CustomerID"
        }
    },
    23: {
        "questionText": "You need to ensure that a user named User1 can truncate tables in schemaA only.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["ALTER", "TRUNCATE", "CONTROL", "EXECUTE"]},
            {"id": "slot2", "options": ["SCHEMA::schemaA", "DATABASE::schemaA", "OBJECT::schemaA", "TABLE::schemaA"]}
        ],
        "correctAnswers": {
            "slot1": "ALTER",
            "slot2": "SCHEMA::schemaA"
        }
    },
    31: {
        "questionText": "You are designing a star schema and need to configure the relationship between OrderItem and Product.\nWhat should you include in the solution? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["The Product ID column", "The Order ID column", "The Customer ID column"]},
            {"id": "slot2", "options": ["Denormalized into the Customer and Product entities", "Snowflake schema with separate Company table", "Normalized bridge table"]}
        ],
        "correctAnswers": {
            "slot1": "The Product ID column",
            "slot2": "Denormalized into the Customer and Product entities"
        }
    },
    34: {
        "questionText": "You are analyzing query folding in Power Query for a Dataflow Gen2.\nSelect the answer choice that completes each statement based on the information presented in the graphic.",
        "slots": [
            {"id": "slot1", "options": ["Some of the transformation steps in the query will fold", "All of the transformation steps in the query will fold", "None of the transformation steps will fold"]},
            {"id": "slot2", "options": ["Microsoft Power Query engine", "Lakehouse SQL query engine", "Azure Cosmos DB engine"]}
        ],
        "correctAnswers": {
            "slot1": "Some of the transformation steps in the query will fold",
            "slot2": "Microsoft Power Query engine"
        }
    },
    50: {
        "questionText": "You need to create a shortcut to storage1 in Lakehouse1.\nWhich connection and endpoint should you specify? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["https", "abfss", "dfs"]},
            {"id": "slot2", "options": ["dfs.core.windows.net", "blob.core.windows.net", "file.core.windows.net"]}
        ],
        "correctAnswers": {
            "slot1": "https",
            "slot2": "dfs.core.windows.net"
        }
    },
    52: {
        "questionText": "You are configuring Direct Lake fallback behavior for a semantic model.\nSelect the answer choice that completes each statement based on the information presented in the graphic.",
        "slots": [
            {"id": "slot1", "options": ["Automatic", "DirectQueryOnly", "ImportOnly"]},
            {"id": "slot2", "options": ["DirectQuery", "Import", "Dual"]}
        ],
        "correctAnswers": {
            "slot1": "Automatic",
            "slot2": "DirectQuery"
        }
    },
    53: {
        "questionText": "You have a Fabric notebook and need to use PySpark to add a calculated tax column to a DataFrame.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["df.withColumn", "df.select", "df.filter", "df.drop"]},
            {"id": "slot2", "options": ["col('SalesAmount') * 1.1", "lit('SalesAmount') * 1.1", "expr('Tax')"]}
        ],
        "correctAnswers": {
            "slot1": "df.withColumn",
            "slot2": "col('SalesAmount') * 1.1"
        }
    },
    61: {
        "questionText": "You are configuring connectivity to an on-premises data gateway in Microsoft Fabric.\nWhich authentication method and privacy level should you select? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Single sign-on (SSO) authentication", "Basic authentication", "Anonymous authentication", "OAuth 2.0"]},
            {"id": "slot2", "options": ["Organizational", "Private", "Public"]}
        ],
        "correctAnswers": {
            "slot1": "Single sign-on (SSO) authentication",
            "slot2": "Organizational"
        }
    },
    65: {
        "questionText": "You are saving Research division data for Productline1 as managed tables in Lakehouse1 using PySpark.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["delta", "parquet", "csv", "json"]},
            {"id": "slot2", "options": ["Tables/productline1", "Files/productline1", "External/productline1"]}
        ],
        "correctAnswers": {
            "slot1": "delta",
            "slot2": "Tables/productline1"
        }
    },
    67: {
        "questionText": "You need to assign workspace roles for the Research division workspaces to meet the data analytics requirements.\nWhich role should you assign to ResearchReviewersGroup1 and ResearchReviewersGroup2? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Viewer", "Contributor", "Member", "Admin"]},
            {"id": "slot2", "options": ["Viewer", "Contributor", "Member", "Admin"]}
        ],
        "correctAnswers": {
            "slot1": "Viewer",
            "slot2": "Viewer"
        }
    },
    68: {
        "questionText": "You are granting granular item-level permissions in Microsoft Fabric.\nWhich permission should you assign to User1 and User2? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["ReadAll", "Read", "ReadData", "Build"]},
            {"id": "slot2", "options": ["Read", "ReadAll", "ReadData", "Build"]}
        ],
        "correctAnswers": {
            "slot1": "ReadAll",
            "slot2": "Read"
        }
    },
    72: {
        "questionText": "You need to read Parquet files from ADLS Gen2 and write them as a managed Delta table in Lakehouse1.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["spark.read.parquet", "spark.read.delta", "spark.read.csv"]},
            {"id": "slot2", "options": ["mode('overwrite').format('delta').saveAsTable('sales')", "mode('append').format('parquet').save('sales')", "format('delta').save('Files/sales')"]}
        ],
        "correctAnswers": {
            "slot1": "spark.read.parquet",
            "slot2": "mode('overwrite').format('delta').saveAsTable('sales')"
        }
    },
    74: {
        "questionText": "You are appending data into an existing Delta Lake table using PySpark.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["append", "overwrite", "ignore", "errorifexists"]},
            {"id": "slot2", "options": ["delta", "parquet", "orc"]}
        ],
        "correctAnswers": {
            "slot1": "append",
            "slot2": "delta"
        }
    },
    75: {
        "questionText": "You need to write a T-SQL query that handles NULL values by substituting Weight, then Quantity, or defaulting to 1.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["COALESCE (Weight, Quantity, 1)", "ISNULL(Weight, Quantity)", "NULLIF(Weight, 1)"]},
            {"id": "slot2", "options": ["AS ChargedQuantity", "AS TotalWeight", "AS UnitCount"]}
        ],
        "correctAnswers": {
            "slot1": "COALESCE (Weight, Quantity, 1)",
            "slot2": "AS ChargedQuantity"
        }
    },
    82: {
        "questionText": "You need to create a table in a Fabric warehouse from the results of a SELECT query.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["CREATE TABLE dbo.POSCustomers AS SELECT", "SELECT INTO dbo.POSCustomers", "CREATE TABLE dbo.POSCustomers AS CLONE OF"]},
            {"id": "slot2", "options": ["FROM POS1.dbo.Customers", "INTO POS1.dbo.Customers", "UPDATE POS1.dbo.Customers"]}
        ],
        "correctAnswers": {
            "slot1": "CREATE TABLE dbo.POSCustomers AS SELECT",
            "slot2": "FROM POS1.dbo.Customers"
        }
    },
    90: {
        "questionText": "You need to create a DAX measure that ignores filters on all columns except CustomerKey.\nHow should you complete the DAX expression? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["CALCULATE", "SUMMARIZE", "FILTER", "VALUES"]},
            {"id": "slot2", "options": ["ALLEXCEPT(Sales, Sales[CustomerKey])", "ALL(Sales)", "ALLSELECTED(Sales)", "REMOVEFILTERS()"]}
        ],
        "correctAnswers": {
            "slot1": "CALCULATE",
            "slot2": "ALLEXCEPT(Sales, Sales[CustomerKey])"
        }
    },
    97: {
        "questionText": "You need to find the highest value among three numeric columns in Fabric T-SQL.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["GREATEST(ListPrice, WholesalePrice, AgentPrice)", "MAX(ListPrice, WholesalePrice, AgentPrice)", "HIGHEST(ListPrice, WholesalePrice, AgentPrice)"]},
            {"id": "slot2", "options": ["AS HighestSellingPrice", "AS MaxPrice", "AS TopPrice"]}
        ],
        "correctAnswers": {
            "slot1": "GREATEST(ListPrice, WholesalePrice, AgentPrice)",
            "slot2": "AS HighestSellingPrice"
        }
    },
    99: {
        "questionText": "You need to truncate a date to the beginning of the week in T-SQL in Fabric Warehouse.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["DATETRUNC", "DATEADD", "DATEDIFF", "DATEPART"]},
            {"id": "slot2", "options": ["week", "weekday", "day", "month"]}
        ],
        "correctAnswers": {
            "slot1": "DATETRUNC",
            "slot2": "weekday"
        }
    },
    102: {
        "questionText": "You need to create a DAX measure that calculates Total Sales for the same period last year.\nHow should you complete the DAX expression? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["CALCULATE", "SUM", "TOTALYTD", "PARALLELPERIOD"]},
            {"id": "slot2", "options": ["SAMEPERIODLASTYEAR('Date'[Date])", "PREVIOUSYEAR('Date'[Date])", "DATEADD('Date'[Date], -1, YEAR)"]}
        ],
        "correctAnswers": {
            "slot1": "CALCULATE",
            "slot2": "SAMEPERIODLASTYEAR('Date'[Date])"
        }
    },
    110: {
        "questionText": "You are using PySpark to write data into the lakehouse Tables folder in Delta format.\nHow should you complete the code? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["format('delta')", "format('parquet')", "format('csv')"]},
            {"id": "slot2", "options": ["save('Tables/productline2')", "save('Files/productline2')", "saveAsTable('Files/productline2')"]}
        ],
        "correctAnswers": {
            "slot1": "format('delta')",
            "slot2": "save('Tables/productline2')"
        }
    },
    115: {
        "questionText": "You are optimizing a 100-million row fact table in a Power BI semantic model to reduce memory usage.\nWhat should you do on each column? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Remove the column", "Change data type to Text", "Create calculated column"]},
            {"id": "slot2", "options": ["Split into separate Date and Time columns", "Keep DateTime as single column", "Convert to string"]}
        ],
        "correctAnswers": {
            "slot1": "Remove the column",
            "slot2": "Split into separate Date and Time columns"
        }
    },
    121: {
        "questionText": "You are designing an analytical data model and classifying tables in a star schema.\nSelect the appropriate table type for each entity in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Dimension", "Fact", "Bridge", "Outrigger"]},
            {"id": "slot2", "options": ["Fact", "Dimension", "Bridge", "Accumulating Snapshot"]}
        ],
        "correctAnswers": {
            "slot1": "Dimension",
            "slot2": "Fact"
        }
    },
    133: {
        "questionText": "You are configuring a Direct Lake semantic model with row and column level security.\nSelect the answer choice that completes each statement based on the information presented in the graphic.",
        "slots": [
            {"id": "slot1", "options": ["Direct Lake mode reads Delta tables directly from OneLake", "Direct Lake mode imports Parquet files into Analysis Services cache", "Direct Lake mode runs T-SQL queries against SQL Endpoint"]},
            {"id": "slot2", "options": ["Fallback to DirectQuery mode", "Query error", "Cached import result"]}
        ],
        "correctAnswers": {
            "slot1": "Direct Lake mode reads Delta tables directly from OneLake",
            "slot2": "Fallback to DirectQuery mode"
        }
    },
    145: {
        "questionText": "You are selecting a dataset storage mode in Fabric that supports MDX hierarchies and calculated columns.\nHow should you configure the model? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Import", "Direct Lake", "DirectQuery"]},
            {"id": "slot2", "options": ["MDX hierarchies and calculated columns", "Real-time Parquet read without import", "Real-time query pushdown"]}
        ],
        "correctAnswers": {
            "slot1": "Import",
            "slot2": "MDX hierarchies and calculated columns"
        }
    },
    149: {
        "questionText": "You need to write a T-SQL query that calculates total sales for orders shipped to Australia.\nHow should you complete the statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["SUM(s.Quantity * s.UnitPrice)", "COUNT(s.Quantity)", "AVG(s.UnitPrice)"]},
            {"id": "slot2", "options": ["INNER JOIN", "LEFT JOIN", "FULL OUTER JOIN", "CROSS JOIN"]}
        ],
        "correctAnswers": {
            "slot1": "SUM(s.Quantity * s.UnitPrice)",
            "slot2": "INNER JOIN"
        }
    },
    150: {
        "questionText": "You are configuring security on sensitive payroll and salary information in Fabric.\nWhat should you use for each table? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Column-level security", "Row-level security", "Dynamic data masking"]},
            {"id": "slot2", "options": ["Row-level security", "Column-level security", "Dynamic data masking"]}
        ],
        "correctAnswers": {
            "slot1": "Column-level security",
            "slot2": "Row-level security"
        }
    },
    158: {
        "questionText": "You need to write a T-SQL query that calculates average trip distance per trip ID in Fabric Warehouse.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["(sum(t.tripDistance) / count(t.tripID))", "avg(t.tripDistance)", "sum(t.tripDistance)"]},
            {"id": "slot2", "options": ["GROUP BY", "ORDER BY", "PARTITION BY"]}
        ],
        "correctAnswers": {
            "slot1": "(sum(t.tripDistance) / count(t.tripID))",
            "slot2": "GROUP BY"
        }
    },
    159: {
        "questionText": "You need to write a stored procedure in Fabric Warehouse that returns distinct customer values.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["BEGIN", "START", "DECLARE", "EXECUTE"]},
            {"id": "slot2", "options": ["DISTINCT", "ALL", "UNIQUE"]}
        ],
        "correctAnswers": {
            "slot1": "BEGIN",
            "slot2": "DISTINCT"
        }
    },
    162: {
        "questionText": "You need to join customer address records in Fabric T-SQL ensuring only matching records are returned.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "CROSS JOIN"]},
            {"id": "slot2", "options": ["A.AddressID = CA.AddressID", "A.CustomerID = CA.CustomerID", "A.PostalCode = CA.PostalCode"]}
        ],
        "correctAnswers": {
            "slot1": "INNER JOIN",
            "slot2": "A.AddressID = CA.AddressID"
        }
    },
    168: {
        "questionText": "You are configuring Fabric deployment pipeline stage parameters.\nWhich two settings should you use? To answer, select the appropriate settings in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Development workspace", "Production workspace", "Test workspace"]},
            {"id": "slot2", "options": ["Workspace_DEV", "Workspace_PROD", "Workspace_TEST"]}
        ],
        "correctAnswers": {
            "slot1": "Development workspace",
            "slot2": "Workspace_DEV"
        }
    },
    169: {
        "questionText": "You are reviewing relationship cardinality in a Power BI semantic model.\nSelect the appropriate cardinality and cross-filter direction based on the graphic.",
        "slots": [
            {"id": "slot1", "options": ["Many-to-many (*:*)", "One-to-many (1:*)", "One-to-one (1:1)"]},
            {"id": "slot2", "options": ["Single", "Both"]}
        ],
        "correctAnswers": {
            "slot1": "Many-to-many (*:*)",
            "slot2": "Single"
        }
    },
    171: {
        "questionText": "You are configuring external tool connectivity to read Delta tables in OneLake.\nSelect the answer choice that completes each statement based on the information presented in the graphic.",
        "slots": [
            {"id": "slot1", "options": ["OneLake endpoint", "SQL analytics endpoint", "Blob storage endpoint"]},
            {"id": "slot2", "options": ["abfss://", "https://", "wasbs://"]}
        ],
        "correctAnswers": {
            "slot1": "OneLake endpoint",
            "slot2": "abfss://"
        }
    },
    174: {
        "questionText": "You need to safely convert data types in Fabric T-SQL without aborting the query on error.\nHow should you complete the statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["TRY_CAST(item_name AS varchar(20))", "CAST(item_name AS varchar(20))", "CONVERT(varchar(20), item_name)"]},
            {"id": "slot2", "options": ["TRY_CONVERT(int, code)", "CONVERT(int, code)", "PARSE(code AS int)"]}
        ],
        "correctAnswers": {
            "slot1": "TRY_CAST(item_name AS varchar(20))",
            "slot2": "TRY_CONVERT(int, code)"
        }
    },
    177: {
        "questionText": "You need to return all employees and any matching contract records in Fabric T-SQL.\nHow should you complete the statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["LEFT OUTER JOIN", "INNER JOIN", "RIGHT OUTER JOIN", "CROSS JOIN"]},
            {"id": "slot2", "options": ["ON e.EmployeeID = c.EmployeeID", "ON e.DepartmentID = c.DepartmentID", "ON e.Name = c.Name"]}
        ],
        "correctAnswers": {
            "slot1": "LEFT OUTER JOIN",
            "slot2": "ON e.EmployeeID = c.EmployeeID"
        }
    },
    178: {
        "questionText": "You need to write a KQL query in Real-Time Analytics that adds calculated fields without discarding existing columns.\nHow should you complete the query? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["extend", "project", "summarize", "evaluate"]},
            {"id": "slot2", "options": ["project-away", "project-keep", "distinct"]}
        ],
        "correctAnswers": {
            "slot1": "extend",
            "slot2": "project-away"
        }
    },
    179: {
        "questionText": "You need to write a T-SQL query that groups sales orders by calendar year in Fabric Warehouse.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["SELECT YEAR(SO.ModifiedDate) AS OrderDate", "SELECT DATEPART(day, SO.ModifiedDate)", "SELECT MONTH(SO.ModifiedDate)"]},
            {"id": "slot2", "options": ["GROUP BY YEAR(SO.ModifiedDate)", "ORDER BY SO.ModifiedDate", "HAVING YEAR(SO.ModifiedDate) > 2020"]}
        ],
        "correctAnswers": {
            "slot1": "SELECT YEAR(SO.ModifiedDate) AS OrderDate",
            "slot2": "GROUP BY YEAR(SO.ModifiedDate)"
        }
    },
    183: {
        "questionText": "You are auditing a semantic model in Power BI Desktop.\nSelect the answer choice that completes each statement based on the information presented in the graphic.",
        "slots": [
            {"id": "slot1", "options": ["Calculation group", "Calculated table", "Field parameter"]},
            {"id": "slot2", "options": ["Calculation item", "Measure", "KPI"]}
        ],
        "correctAnswers": {
            "slot1": "Calculation group",
            "slot2": "Calculation item"
        }
    },
    185: {
        "questionText": "You are configuring OneLake integration for Power BI semantic models in Workspace1.\nWhat should you do for Model1 and Workspace1? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Enable OneLake integration", "Export data to Excel", "Configure DirectQuery"]},
            {"id": "slot2", "options": ["Fabric capacity assigned", "Pro license assigned", "Premium Per User assigned"]}
        ],
        "correctAnswers": {
            "slot1": "Enable OneLake integration",
            "slot2": "Fabric capacity assigned"
        }
    },
    191: {
        "questionText": "You need to return the top 3 selling products from Fabric Warehouse.\nHow should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["TOP (3)", "LIMIT 3", "FIRST 3"]},
            {"id": "slot2", "options": ["ORDER BY TotalSales DESC", "ORDER BY TotalSales ASC", "GROUP BY TotalSales"]}
        ],
        "correctAnswers": {
            "slot1": "TOP (3)",
            "slot2": "ORDER BY TotalSales DESC"
        }
    },
    198: {
        "questionText": "You need to write a KQL query that partitions continuous telemetry events into sessions based on inactivity threshold.\nHow should you complete the query? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["row_window_session", "session_start", "sliding_window"]},
            {"id": "slot2", "options": ["partition by DeviceID", "order by Timestamp", "summarize count()"]}
        ],
        "correctAnswers": {
            "slot1": "row_window_session",
            "slot2": "partition by DeviceID"
        }
    },
    203: {
        "questionText": "You are resolving a many-to-many relationship between dimensions in a Fabric semantic model.\nWhat should you configure? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Bridging Table", "DirectQuery fallback", "Composite model"]},
            {"id": "slot2", "options": ["Many-to-Many relationship", "Bi-directional cross filter", "Single direction filter"]}
        ],
        "correctAnswers": {
            "slot1": "Bridging Table",
            "slot2": "Many-to-Many relationship"
        }
    },
    209: {
        "questionText": "You are executing Fabric REST API requests to administer workspace items.\nHow should you complete the URL? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["myorg", "admin", "tenant", "organization"]},
            {"id": "slot2", "options": ["v1.0", "beta", "v2.0"]}
        ],
        "correctAnswers": {
            "slot1": "myorg",
            "slot2": "v1.0"
        }
    },
    212: {
        "questionText": "You are establishing star schema relationships between Sales, Customers, and Stores.\nHow should you configure the relationship? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["Fact table (Sales)", "Dimension table (Customers)", "Bridge table"]},
            {"id": "slot2", "options": ["Dimension table (Customers)", "Fact table (Sales)", "Bridge table"]}
        ],
        "correctAnswers": {
            "slot1": "Fact table (Sales)",
            "slot2": "Dimension table (Customers)"
        }
    },
    220: {
        "questionText": "You need to create a PySpark script that standardizes customer country names in a DataFrame.\nHow should you complete the script? To answer, select the appropriate options in the answer area.",
        "slots": [
            {"id": "slot1", "options": ["withColumn", "select", "filter", "transform"]},
            {"id": "slot2", "options": ["when(col('Country') == 'USA', 'United States').otherwise(col('Country'))", "replace('USA', 'United States')", "map('Country')"]}
        ],
        "correctAnswers": {
            "slot1": "withColumn",
            "slot2": "when(col('Country') == 'USA', 'United States').otherwise(col('Country'))"
        }
    }
}

# scripts/dp600_specialized.py
# Definições estruturadas para as questões Hotspot (Dropdown e Yes/No Grid) e Drag & Drop da DP-600.

YES_NO_DATA = {
    12: {
        "questionText": "You run a Python script in a Fabric notebook that uses the Power BI Python SDK (powerbiclient) to interact with Power BI visuals.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "The code embeds an existing Power BI report."},
            {"id": "s2", "text": "The code creates a Power BI report."},
            {"id": "s3", "text": "The code displays a summary of the DataFrame."}
        ],
        "correctAnswers": {"s1": "No", "s2": "Yes", "s3": "No"}
    },
    39: {
        "questionText": "You have a Fabric warehouse that contains a table named dbo.FactSales.\nYou run the following T-SQL command:\nCREATE TABLE test.FactSales AS CLONE OF dbo.FactSales;\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "A replica of dbo.FactSales is created in the test schema by copying the metadata only."},
            {"id": "s2", "text": "Changes made to dbo.FactSales will automatically reflect in test.FactSales."},
            {"id": "s3", "text": "The test.FactSales table consumes additional storage equal to dbo.FactSales immediately upon creation."}
        ],
        "correctAnswers": {"s1": "Yes", "s2": "No", "s3": "No"}
    },
    41: {
        "questionText": "You are writing data to a Fabric lakehouse by using Apache Spark with the following partitionBy command:\ndf.write.partitionBy('Year', 'Month').mode('overwrite').parquet('Files/SalesOrder')\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "The results will form a hierarchy of folders for each partition key."},
            {"id": "s2", "text": "Partitioning improves query performance by enabling partition elimination during reads."},
            {"id": "s3", "text": "Existing files in the target path are preserved when mode('overwrite') executes."}
        ],
        "correctAnswers": {"s1": "Yes", "s2": "Yes", "s3": "No"}
    },
    45: {
        "questionText": "You have a Fabric notebook that reads a CSV file named Sales_raw.csv containing 12 columns by using the following code:\ndf = spark.read.csv('Files/Sales_raw.csv').select('OrderDate', 'CustomerID', 'TotalAmount')\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "The Spark engine will initially read all 12 columns from the CSV file before applying column selection in memory."},
            {"id": "s2", "text": "Removing partitions will reduce overall query execution time on large datasets."},
            {"id": "s3", "text": "Adding inferSchema='true' will increase the execution time of the read operation."}
        ],
        "correctAnswers": {"s1": "Yes", "s2": "No", "s3": "Yes"}
    },
    112: {
        "questionText": "You have a Fabric notebook that reads an unpartitioned CSV file named Sales_raw.csv containing 12 columns.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "The Spark engine will read only the selected columns from Sales_raw.csv because of column pruning."},
            {"id": "s2", "text": "Spark natively supports column pruning for raw uncompressed CSV files."},
            {"id": "s3", "text": "Converting the dataset to Delta Parquet format enables column pruning and predicate pushdown."}
        ],
        "correctAnswers": {"s1": "No", "s2": "No", "s3": "Yes"}
    },
    117: {
        "questionText": "You have a Fabric warehouse that contains a user-defined function named Dimension.GetDirectReports.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "Dimension.GetDirectReports is a scalar T-SQL function."},
            {"id": "s2", "text": "Dimension.GetDirectReports can be called inside an expression where a scalar value is expected."},
            {"id": "s3", "text": "Dimension.GetDirectReports is an inline table-valued function."}
        ],
        "correctAnswers": {"s1": "No", "s2": "No", "s3": "Yes"}
    },
    123: {
        "questionText": "You have a Fabric warehouse. You execute the following statement:\nCREATE TABLE dbo.SalesClone AS CLONE OF dbo.Sales;\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "CREATE TABLE AS CLONE OF creates a zero-copy clone of the source table."},
            {"id": "s2", "text": "Modifications made to dbo.SalesClone will modify the original dbo.Sales table."},
            {"id": "s3", "text": "Storage consumption doubles immediately upon running the CLONE command."}
        ],
        "correctAnswers": {"s1": "Yes", "s2": "No", "s3": "No"}
    },
    136: {
        "questionText": "You have a Fabric tenant that contains a domain named Domain1, a workspace named Workspace1, and a workspace named Workspace3.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "User2 is assigned the Contributor role for Workspace3."},
            {"id": "s2", "text": "User3 is assigned the Viewer role for Workspace3."},
            {"id": "s3", "text": "User3 is assigned the Viewer role for Workspace1."}
        ],
        "correctAnswers": {"s1": "No", "s2": "Yes", "s3": "No"}
    },
    140: {
        "questionText": "You have a Fabric Git integration repository that contains a report definition file named definition.pbir.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "definition.pbir is in the PBIR-Legacy format."},
            {"id": "s2", "text": "Report definitions in PBIR format cannot be tracked in source control."},
            {"id": "s3", "text": "PBIR format enables enhanced collaborative development and fine-grained Git tracking."}
        ],
        "correctAnswers": {"s1": "No", "s2": "No", "s3": "Yes"}
    },
    146: {
        "questionText": "You have a Fabric warehouse. You run a T-SQL query that summarizes sales by product category over the last 30 days.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "The query excludes sales that have a Status of Cancelled."},
            {"id": "s2", "text": "The query calculates the total sales of each product category for the last 30 days."},
            {"id": "s3", "text": "The query includes product categories that have had zero sales during the last 30 days."}
        ],
        "correctAnswers": {"s1": "Yes", "s2": "Yes", "s3": "No"}
    },
    157: {
        "questionText": "You have a deployment pipeline named Pipeline1 that deploys items from Workspace_DEV to Workspace_TEST.\nWorkspace_DEV contains a dataflow named DF1 and a semantic model named Model1.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "DF1 will be deployed to Workspace_TEST."},
            {"id": "s2", "text": "Data from Model1 will be deployed to Workspace_TEST."},
            {"id": "s3", "text": "The scheduled refresh policy for Model1 will be deployed to Workspace_TEST."}
        ],
        "correctAnswers": {"s1": "Yes", "s2": "No", "s3": "No"}
    },
    161: {
        "questionText": "You have a Fabric warehouse that contains sales records.\nYou execute a query that aggregates TotalRevenue for the current year.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "The statement returns Region values when a Sales item has a RefundStatus of Refunded."},
            {"id": "s2", "text": "The statement only returns TransactionDate values that occurred during the current year."},
            {"id": "s3", "text": "The TotalRevenue calculation aggregates SalesAmount values that have a RefundStatus of Refunded."}
        ],
        "correctAnswers": {"s1": "No", "s2": "Yes", "s3": "No"}
    },
    211: {
        "questionText": "You have a semantic model in Fabric that contains a measure named Measure1 calculated as:\nMeasure1 = DIVIDE(SUM(Sales[SalesAmount]), CALCULATE(SUM(Sales[SalesAmount]), ALL(Product)))\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "Measure1 will return an error if there are no sales for all products."},
            {"id": "s2", "text": "Measure1 will return a decimal value that represents the ratio of product sales to total sales."},
            {"id": "s3", "text": "The denominator of Measure1 will be calculated by using the modified filter context."}
        ],
        "correctAnswers": {"s1": "No", "s2": "Yes", "s3": "Yes"}
    },
    219: {
        "questionText": "You have a Fabric warehouse with tables DimCustomer and DimGeography.\nYou run a T-SQL query joining DimCustomer and DimGeography on GeographyKey.\nFor each of the following statements, select Yes if the statement is true. Otherwise, select No.",
        "statements": [
            {"id": "s1", "text": "Query1 will return multiple rows for a single customer if CustomerKey is duplicated."},
            {"id": "s2", "text": "If a customer record in DimCustomer has a GeographyKey value that does NOT exist in DimGeography, it is returned."},
            {"id": "s3", "text": "Adding the clause GROUP BY g.EnglishCountryRegionName will cause an execution error."}
        ],
        "correctAnswers": {"s1": "No", "s2": "No", "s3": "No"}
    }
}

DRAG_DROP_DATA = {
    18: {
        "questionText": "You have a Fabric tenant that contains a semantic model with retail store data.\nYou need to write a DAX query executed via XMLA endpoint returning stores opened since December 1, 2023.\nHow should you complete the DAX expression? To answer, drag the appropriate values to the correct targets.",
        "items": [
            {"id": "i1", "text": "DEFINE"},
            {"id": "i2", "text": "EVALUATE"},
            {"id": "i3", "text": "SUMMARIZE"},
            {"id": "i4", "text": "CALCULATE"}
        ],
        "targets": [
            {"id": "t1", "label": "Define variables and temporary calculation context"},
            {"id": "t2", "label": "Execute and return the result table"},
            {"id": "t3", "label": "Summarize columns and group Store data"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    47: {
        "questionText": "You are creating a dataflow in Fabric to ingest data from an Azure SQL database using a T-SQL statement.\nYou need to ensure that any foldable Power Query transformation steps are processed by the SQL Server engine.\nHow should you complete the code? To answer, drag the appropriate values to the correct targets.",
        "items": [
            {"id": "i1", "text": "Value.NativeQuery"},
            {"id": "i2", "text": "EnableFolding = true"},
            {"id": "i3", "text": "Table.SelectRows"},
            {"id": "i4", "text": "Sql.Database"}
        ],
        "targets": [
            {"id": "t1", "label": "Execute direct SQL query inside Power Query M code"},
            {"id": "t2", "label": "Ensure transformations fold and push down to SQL Server"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2"}
    },
    48: {
        "questionText": "You have a Fabric Lakehouse containing Delta tables.\nYou need to configure scheduled maintenance tasks to optimize storage and remove unneeded historical files.\nMatch each maintenance task to the appropriate action.",
        "items": [
            {"id": "i1", "text": "Run the VACUUM command on a schedule"},
            {"id": "i2", "text": "Run the OPTIMIZE command on a schedule"},
            {"id": "i3", "text": "Run REFRESH TABLE"}
        ],
        "targets": [
            {"id": "t1", "label": "Remove historical Parquet files that are no longer referenced"},
            {"id": "t2", "label": "Compact small files into optimal 1GB Parquet chunks"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2"}
    },
    70: {
        "questionText": "You are designing an orchestration architecture in Microsoft Fabric Data Factory.\nMatch each orchestration component to its primary triggering or execution mechanism.",
        "items": [
            {"id": "i1", "text": "A Schedule trigger"},
            {"id": "i2", "text": "A Web activity"},
            {"id": "i3", "text": "A Tumbling window trigger"}
        ],
        "targets": [
            {"id": "t1", "label": "Execute the orchestration pipeline periodically at fixed calendar times"},
            {"id": "t2", "label": "Call an external REST endpoint or notification webhook"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2"}
    },
    71: {
        "questionText": "You have a Fabric notebook. You need to use PySpark to modify an existing column and cast it to an integer.\nHow should you complete the code? To answer, drag the appropriate values to the correct targets.",
        "items": [
            {"id": "i1", "text": "withColumn"},
            {"id": "i2", "text": "col"},
            {"id": "i3", "text": "cast"},
            {"id": "i4", "text": "select"}
        ],
        "targets": [
            {"id": "t1", "label": "Add or replace column in DataFrame"},
            {"id": "t2", "label": "Reference column within DataFrame"},
            {"id": "t3", "label": "Convert column data type"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    78: {
        "questionText": "You are designing slowly changing dimensions (SCD) for an enterprise star schema in Microsoft Fabric.\nMatch each business entity to the appropriate SCD type.",
        "items": [
            {"id": "i1", "text": "Type 1 SCD"},
            {"id": "i2", "text": "Type 2 SCD"},
            {"id": "i3", "text": "Type 3 SCD"}
        ],
        "targets": [
            {"id": "t1", "label": "Customer records requiring full history tracking of address changes"},
            {"id": "t2", "label": "Product descriptions requiring in-place updates with no history"}
        ],
        "correctMapping": {"t1": "i2", "t2": "i1"}
    },
    88: {
        "questionText": "You need to identify and optimize the slowest DAX queries in a Power BI report using Performance Analyzer and DAX Studio.\nWhich four actions should you perform in sequence? To answer, drag the appropriate actions to the correct steps.",
        "items": [
            {"id": "i1", "text": "Capture a Recording in Performance Analyzer"},
            {"id": "i2", "text": "Sort the Duration (ms) Column in Descending Order by DAX Query Time"},
            {"id": "i3", "text": "Copy the First Query to DAX Studio"},
            {"id": "i4", "text": "Enable Query Timings and Server Timings, Then Run the Query"}
        ],
        "targets": [
            {"id": "t1", "label": "Step 1"},
            {"id": "t2", "label": "Step 2"},
            {"id": "t3", "label": "Step 3"},
            {"id": "t4", "label": "Step 4"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3", "t4": "i4"}
    },
    93: {
        "questionText": "You need to configure Object-Level Security (OLS) on a sensitive column in a Fabric semantic model.\nWhich three actions should you perform in sequence? To answer, drag the appropriate actions to the correct steps.",
        "items": [
            {"id": "i1", "text": "Open the model in Tabular Editor"},
            {"id": "i2", "text": "Select the Address column in SalesAddress"},
            {"id": "i3", "text": "Set Object Level Security to None for SalesRegionManager"},
            {"id": "i4", "text": "Publish to Web from Power BI Desktop"}
        ],
        "targets": [
            {"id": "t1", "label": "Step 1"},
            {"id": "t2", "label": "Step 2"},
            {"id": "t3", "label": "Step 3"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    116: {
        "questionText": "You need to write a T-SQL query in a Fabric Warehouse that returns the top 1,000 occurrences of CustomerAltKey.\nHow should you complete the query? To answer, drag the appropriate clauses to the correct targets.",
        "items": [
            {"id": "i1", "text": "SELECT TOP(1000) CustomerAltKey, COUNT(*)"},
            {"id": "i2", "text": "FROM DimCustomer"},
            {"id": "i3", "text": "GROUP BY CustomerAltKey"},
            {"id": "i4", "text": "ORDER BY CustomerAltKey"}
        ],
        "targets": [
            {"id": "t1", "label": "Projection and occurrence count"},
            {"id": "t2", "label": "Source dimension table"},
            {"id": "t3", "label": "Group rows by customer key"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    139: {
        "questionText": "You are cleaning customer records in Power Query and need to remove older duplicate versions.\nWhich three actions should you perform in sequence? To answer, drag the appropriate actions to the correct steps.",
        "items": [
            {"id": "i1", "text": "Group by CustomerID and calculate the max version date per customer ID"},
            {"id": "i2", "text": "Expand the All Rows detail column"},
            {"id": "i3", "text": "Filter rows where version date equals max version date"},
            {"id": "i4", "text": "Delete the CustomerID column"}
        ],
        "targets": [
            {"id": "t1", "label": "Step 1"},
            {"id": "t2", "label": "Step 2"},
            {"id": "t3", "label": "Step 3"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    167: {
        "questionText": "You need to configure Git integration for Workspace1 in Microsoft Fabric.\nWhich three actions should you perform in sequence? To answer, drag the appropriate actions to the correct steps.",
        "items": [
            {"id": "i1", "text": "Connect Workspace1 to a Git provider"},
            {"id": "i2", "text": "Sync Workspace1 with the repository"},
            {"id": "i3", "text": "Configure branch policies in Azure DevOps"},
            {"id": "i4", "text": "Delete local files"}
        ],
        "targets": [
            {"id": "t1", "label": "Step 1"},
            {"id": "t2", "label": "Step 2"},
            {"id": "t3", "label": "Step 3"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    172: {
        "questionText": "You need to configure workspace permissions in Microsoft Fabric based on user responsibilities.\nMatch each Fabric workspace role to its capability.",
        "items": [
            {"id": "i1", "text": "Contributor"},
            {"id": "i2", "text": "Admin"},
            {"id": "i3", "text": "Viewer"}
        ],
        "targets": [
            {"id": "t1", "label": "Can create, edit, and delete items but cannot manage workspace access"},
            {"id": "t2", "label": "Full control of the workspace including assigning and removing users"},
            {"id": "t3", "label": "Read-only access to view items in the workspace"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    175: {
        "questionText": "You are writing a T-SQL query in Fabric Warehouse that classifies prices into tiers using CASE.\nHow should you complete the syntax? To answer, drag the appropriate keywords to the correct targets.",
        "items": [
            {"id": "i1", "text": "CASE"},
            {"id": "i2", "text": "ELSE"},
            {"id": "i3", "text": "END"},
            {"id": "i4", "text": "SWITCH"}
        ],
        "targets": [
            {"id": "t1", "label": "Begins the conditional logic expression"},
            {"id": "t2", "label": "Default value when none of the conditions match"},
            {"id": "t3", "label": "Closes the conditional block"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    184: {
        "questionText": "You are planning data ingestion into Microsoft Fabric OneLake.\nMatch each data source requirement to the appropriate Fabric ingestion mechanism.",
        "items": [
            {"id": "i1", "text": "A pipeline with a Copy activity"},
            {"id": "i2", "text": "An eventstream"},
            {"id": "i3", "text": "A manual file upload"}
        ],
        "targets": [
            {"id": "t1", "label": "Scheduled batch ingestion from external relational databases"},
            {"id": "t2", "label": "Sub-second streaming telemetry ingestion from IoT endpoints"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2"}
    },
    186: {
        "questionText": "You need to write a KQL query in a Fabric KQL database that computes temperature changes between consecutive readings.\nWhich three clauses should you arrange in sequence? To answer, drag the appropriate clauses to the correct steps.",
        "items": [
            {"id": "i1", "text": "weatherdata"},
            {"id": "i2", "text": "| sort by Timestamp asc"},
            {"id": "i3", "text": "| extend Delta_temperature = Temperature - prev(Temperature)"},
            {"id": "i4", "text": "| summarize count()"}
        ],
        "targets": [
            {"id": "t1", "label": "Step 1: Source KQL table"},
            {"id": "t2", "label": "Step 2: Order records chronologically"},
            {"id": "t3", "label": "Step 3: Calculate difference from previous reading"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    197: {
        "questionText": "You are designing slowly changing dimensions (SCD) for an enterprise Lakehouse.\nMatch each dimension modeling requirement to the appropriate SCD approach.",
        "items": [
            {"id": "i1", "text": "Type 2 SCD (Track History)"},
            {"id": "i2", "text": "Type 1 SCD (Overwrite Data)"}
        ],
        "targets": [
            {"id": "t1", "label": "Customer dimension tracking historical changes across time"},
            {"id": "t2", "label": "Product dimension updating attribute values in-place without history"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2"}
    },
    199: {
        "questionText": "You are setting up an enterprise deployment pipeline in Microsoft Fabric with an added intermediate QA environment.\nWhich three actions should you perform in sequence? To answer, drag the appropriate actions to the correct steps.",
        "items": [
            {"id": "i1", "text": "Create a deployment pipeline"},
            {"id": "i2", "text": "Create the QA stage"},
            {"id": "i3", "text": "Assign workspaces to their corresponding pipeline stages"},
            {"id": "i4", "text": "Publish to web"}
        ],
        "targets": [
            {"id": "t1", "label": "Step 1"},
            {"id": "t2", "label": "Step 2"},
            {"id": "t3", "label": "Step 3"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    202: {
        "questionText": "You need to deploy and validate changes across stages in a Fabric deployment pipeline.\nWhich three actions should you perform in sequence? To answer, drag the appropriate actions to the correct steps.",
        "items": [
            {"id": "i1", "text": "Run Pipeline1 from the development stage to the test stage"},
            {"id": "i2", "text": "Refresh Model1 in the test stage"},
            {"id": "i3", "text": "Run Pipeline1 from the test stage to the production stage"},
            {"id": "i4", "text": "Delete Workspace_DEV"}
        ],
        "targets": [
            {"id": "t1", "label": "Step 1"},
            {"id": "t2", "label": "Step 2"},
            {"id": "t3", "label": "Step 3"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2", "t3": "i3"}
    },
    205: {
        "questionText": "You are optimizing composite models in Microsoft Fabric.\nMatch each table to its optimal storage mode.",
        "items": [
            {"id": "i1", "text": "DirectQuery"},
            {"id": "i2", "text": "Dual"},
            {"id": "i3", "text": "Import"}
        ],
        "targets": [
            {"id": "t1", "label": "FactPackageEvents: Large transactional fact table with billions of rows"},
            {"id": "t2", "label": "DimPackage & DimCarrier: Dimension tables linked directly to the DirectQuery fact table"}
        ],
        "correctMapping": {"t1": "i1", "t2": "i2"}
    }
}


// Ana sayfadaki "kaynaktan rapora" bandı. Her sütun bir aşama.
module.exports = [
  {
    stage: { tr: "Kaynak", en: "Sources" },
    items: ["SAP S/4HANA", "SAP BW/4HANA", "SAP HANA", "SQL Server", "PostgreSQL"]
  },
  {
    stage: { tr: "Taşı ve modelle", en: "Move and model" },
    items: ["SAP Datasphere", "SAP Data Services", "Fabric Dataflow Gen2", "Azure Synapse", "PySpark"]
  },
  {
    stage: { tr: "Depola", en: "Store" },
    items: ["Fabric Lakehouse", "Fabric Warehouse", "Snowflake"]
  },
  {
    stage: { tr: "Sun", en: "Serve" },
    items: ["Power BI", "DAX, RLS", "SAP Analytics Cloud", "BusinessObjects WEBI"]
  },
  {
    stage: { tr: "İşlet", en: "Operate" },
    items: {
      tr: ["Kapasite ve gateway yönetimi", "Erişim ve lisanslar", "İzleme ve uyarılar"],
      en: ["Capacity and gateway admin", "Access and licences", "Monitoring and alerts"]
    }
  }
];

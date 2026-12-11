// Ana sayfadaki "kaynaktan rapora" yol haritası. Her durak bir aşama.
module.exports = [
  {
    icon: "source",
    stage: { tr: "Kaynak", en: "Source" },
    text: { tr: "Veri ERP ve operasyonel sistemlerde doğar.", en: "Data starts in ERP and operational systems." },
    items: ["SAP S/4HANA", "SAP BW/4HANA", "SAP HANA", "SQL Server", "PostgreSQL"]
  },
  {
    icon: "move",
    stage: { tr: "Taşı ve modelle", en: "Move and model" },
    text: { tr: "Çekilir, temizlenir ve iş kurallarına göre modellenir.", en: "Extracted, cleaned and modelled around business rules." },
    items: ["SAP Datasphere", "SAP Data Services", "Fabric Dataflow Gen2", "Azure Synapse", "PySpark"]
  },
  {
    icon: "store",
    stage: { tr: "Depola", en: "Store" },
    text: { tr: "Herkesin aynı rakamı gördüğü tek bir yerde durur.", en: "Kept in one place where everyone sees the same number." },
    items: ["Fabric Lakehouse", "Fabric Warehouse", "Snowflake"]
  },
  {
    icon: "serve",
    stage: { tr: "Sun", en: "Serve" },
    text: { tr: "Semantic model ve raporlarla kullanıcıya ulaşır.", en: "Reaches users through semantic models and reports." },
    items: ["Power BI", "DAX, RLS", "SAP Analytics Cloud", "BusinessObjects WEBI"]
  },
  {
    icon: "operate",
    stage: { tr: "İşlet", en: "Operate" },
    text: { tr: "Canlıya alındıktan sonra platform ayakta tutulur.", en: "After go-live, the platform is kept healthy." },
    items: {
      tr: ["Kapasite ve gateway", "Erişim ve lisans", "İzleme ve uyarı"],
      en: ["Capacity and gateways", "Access and licences", "Monitoring and alerts"]
    }
  }
];

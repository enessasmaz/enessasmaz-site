module.exports = [
  {
    slug: "platform-admin",
    icon: "platform",
    title: {
      tr: "Fabric ve Power BI Platform Yönetimi",
      en: "Fabric and Power BI Platform Administration"
    },
    short: {
      tr: "Ortak bir veri platformunu ayakta tutan işler: kapasite, gateway, erişim, izleme ve destek.",
      en: "The work that keeps a shared data platform healthy: capacity, gateways, access, monitoring and support."
    },
    bullets: {
      tr: [
        "Fabric kapasite ve çalışma alanı yönetimi",
        "On-premises data gateway kurulumu, bakımı ve sadeleştirmesi",
        "Fabric notebook ve pipeline ile izleme ve uyarı",
        "Erişim, rol ve lisans yönetimi",
        "Kullanıcı desteği ve dokümantasyon"
      ],
      en: [
        "Fabric capacity and workspace governance",
        "On-premises data gateway setup, maintenance and clean-up",
        "Monitoring and alerting with Fabric notebooks and pipelines",
        "Access, role and licence management",
        "User support and documentation"
      ]
    },
    appliedAt: ["straumann"]
  },
  {
    slug: "datasphere-sac",
    icon: "datasphere",
    title: {
      tr: "SAP Datasphere & SAC İmplementasyonu",
      en: "SAP Datasphere & SAC Implementation"
    },
    short: {
      tr: "Datasphere ile S/4HANA verisini analitik modele dönüştürün; SAC dashboard'larında uçtan uca raporlama.",
      en: "Transform S/4HANA data into analytical models with Datasphere; end-to-end reporting in SAC dashboards."
    },
    bullets: {
      tr: [
        "Datasphere üzerinde data modelleme ve analitik view geliştirme",
        "S/4HANA'dan veri replikasyonu (CDS, ODATA, DirectQuery)",
        "SAP Analytics Cloud dashboard tasarımı ve story geliştirme",
        "Data Builder & Business Builder ile katmanlı modelleme"
      ],
      en: [
        "Data modelling and analytical view development on Datasphere",
        "Data replication from S/4HANA (CDS, ODATA, DirectQuery)",
        "SAP Analytics Cloud dashboard and story design",
        "Layered modelling with Data Builder & Business Builder"
      ]
    },
    appliedAt: ["eczacibasi", "getir", "karaca", "elaraby"]
  },
  {
    slug: "bo-webi",
    icon: "webi",
    title: {
      tr: "SAP BusinessObjects & WEBI Geliştirme",
      en: "SAP BusinessObjects & WEBI Development"
    },
    short: {
      tr: "BO platformunu modernleştirin: 4.2 → 4.3 upgrade, WEBI rapor geliştirme, mobil dashboard ve publication kurulumu.",
      en: "Modernize your BO platform: 4.2 → 4.3 upgrade, WEBI report development, mobile dashboards and publication setup."
    },
    bullets: {
      tr: [
        "SAP BO 4.2 → 4.3 upgrade ve asset migration",
        "Departman bazlı WEBI rapor geliştirme",
        "Mobile BI dashboard tasarımı",
        "Scheduled publication ve dağıtım kurulumu"
      ],
      en: [
        "SAP BO 4.2 → 4.3 upgrade and asset migration",
        "Department-specific WEBI report development",
        "Mobile BI dashboard design",
        "Scheduled publication and distribution setup"
      ]
    },
    appliedAt: ["sampa", "koton", "hascelik", "anatolia-tile"]
  },
  {
    slug: "fabric-powerbi",
    icon: "powerbi",
    title: {
      tr: "Microsoft Fabric & Power BI Geliştirme",
      en: "Microsoft Fabric & Power BI Development"
    },
    short: {
      tr: "Fabric dataflow'ları ile veri katmanını kurun, Power BI'da DAX optimizasyonu ve enterprise-grade RLS uygulayın.",
      en: "Build the data layer with Fabric dataflows; implement DAX optimization and enterprise-grade RLS in Power BI."
    },
    bullets: {
      tr: [
        "Microsoft Fabric dataflow ve view modellemesi",
        "Power BI dashboard tasarımı ve performans optimizasyonu",
        "Karmaşık DAX measure geliştirme",
        "Dynamic Row Level Security (USERPRINCIPALNAME ile çoklu rol)",
        "Workspace ve capacity yönetimi"
      ],
      en: [
        "Microsoft Fabric dataflow and view modelling",
        "Power BI dashboard design and performance optimization",
        "Complex DAX measure development",
        "Dynamic Row Level Security (multi-role with USERPRINCIPALNAME)",
        "Workspace and capacity governance"
      ]
    },
    appliedAt: ["hayat-holding", "esan-eczacibasi", "nestle", "borusan-mak", "kizilay"]
  },
  {
    slug: "etl-dwh",
    icon: "etl",
    title: {
      tr: "ETL & Veri Ambarı",
      en: "ETL & Data Warehouse"
    },
    short: {
      tr: "Snowflake, Synapse ve SAP Data Services ile dayanıklı ETL pipeline'ları ve veri ambarı mimarisi.",
      en: "Resilient ETL pipelines and data warehouse architecture with Snowflake, Synapse and SAP Data Services."
    },
    bullets: {
      tr: [
        "Snowflake veritabanı yönetimi ve performans tuning",
        "SAP Data Services ile ETL süreç tasarımı",
        "Azure Synapse Analytics pipeline geliştirme",
        "MSSQL ve PostgreSQL veri modelleme"
      ],
      en: [
        "Snowflake database management and performance tuning",
        "ETL process design with SAP Data Services",
        "Azure Synapse Analytics pipeline development",
        "MSSQL and PostgreSQL data modelling"
      ]
    },
    appliedAt: ["borusan-mak", "nestle", "logitrans"]
  }
];

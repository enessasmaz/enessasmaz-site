// Güncel görev (ana sayfa ve Hakkımda). Müşteriye özel rakam, kişi ve sistem adı yazılmaz.
module.exports = {
  title: {
    tr: "Şu an: Straumann Group'un Data & Analytics platformunu yönetiyorum",
    en: "Now: running the Data & Analytics platform at Straumann Group"
  },
  lead: {
    tr: "Ocak 2026'dan beri, IBSS üzerinden, İsviçre merkezli grubun global veri ekibiyle İngilizce çalışıyorum. İş rapor geliştirmekten çok, grubun farklı ekiplerinin paylaştığı ortak bir platformu sağlıklı tutmak.",
    en: "Since January 2026, through IBSS, I work in English with the Swiss group's global data team. The job is less about building reports and more about keeping a platform shared by teams across the group in good health."
  },
  points: {
    tr: [
      { h: "Fabric ve Power BI yönetimi", p: "Kapasiteler, çalışma alanları, on-premises gateway, erişim ve roller." },
      { h: "Kendi yazdığım izleme", p: "Fabric notebook ve pipeline'larıyla, gateway düştüğünde ya da bir kapasite sınıra yaklaştığında ekibe haber veren uyarılar." },
      { h: "Gateway sadeleştirmesi", p: "Merkezi gateway'i yeniden kurdum ve üzerindeki bağlantıları gerçekten ihtiyaç duyanlara indirdim." },
      { h: "SAP tarafı", p: "SAP Analytics Cloud'da lisans ve erişim temizliği, Datasphere ve Snowflake için ikinci seviye destek." }
    ],
    en: [
      { h: "Fabric and Power BI administration", p: "Capacities, workspaces, the on-premises gateway, access and roles." },
      { h: "Monitoring I built myself", p: "Fabric notebooks and pipelines that alert the team when the gateway drops or a capacity gets close to its limit." },
      { h: "Gateway clean-up", p: "Rebuilt the central gateway and cut its connections back to the ones that need it." },
      { h: "The SAP side", p: "Licence and access clean-up on SAP Analytics Cloud, second-level support for Datasphere and Snowflake." }
    ]
  }
};

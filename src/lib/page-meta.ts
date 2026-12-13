export function pageMeta(title: string) {
  const description = "نظام إدارة الجودة لكلورايد مصر — تقارير الفحص ومتابعة جودة تصنيع البطاريات.";
  return {
    meta: [
      { title: `${title} | CHLORIDE QMS` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | CHLORIDE QMS` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

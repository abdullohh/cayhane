import { saveSettings } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/Status";
import { ActionForm, Submit } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Настройки" };

export default async function Settings() {
  await requireAdmin();
  const [s, cats] = await Promise.all([getSettings(), db.category.findMany({ orderBy: { sortOrder: "asc" } })]);
  const f = (name: string, label: string, value: string, type = "text") => (
    <label className="field"><span className="label">{label}</span><input name={name} type={type} defaultValue={value} className="input" /></label>
  );
  return (
    <>
      <PageTitle title="Настройки сайта" />
      <ActionForm action={saveSettings} className="max-w-4xl space-y-12">
        <fieldset className="grid gap-6 sm:grid-cols-3">
          <legend className="kicker mb-4 text-muted">Контакты</legend>
          {f("phone", "Телефон", s.phone, "tel")}
          {f("telegramBot", "Telegram-бот", s.telegramBot, "url")}
          {f("instagram", "Instagram", s.instagram, "url")}
        </fieldset>
        <fieldset className="grid gap-6 sm:grid-cols-3">
          <legend className="kicker mb-4 text-muted">Главная: заголовок и подпись</legend>
          {f("heroTitle_ru", "Заголовок RU", s.heroTitle.ru)}{f("heroTitle_uz", "Заголовок UZ", s.heroTitle.uz)}{f("heroTitle_en", "Заголовок EN", s.heroTitle.en)}
          {f("heroLine_ru", "Подпись RU", s.heroLine.ru)}{f("heroLine_uz", "Подпись UZ", s.heroLine.uz)}{f("heroLine_en", "Подпись EN", s.heroLine.en)}
        </fieldset>
        <fieldset>
          <legend className="kicker mb-4 text-muted">«Рекомендуем попробовать» на главной</legend>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="promoEnabled" defaultChecked={s.promo.enabled} className="accent-burgundy" /> Показывать</label>
            <label className="flex items-center gap-2">Карточек <input type="number" name="promoCount" min={1} max={12} defaultValue={s.promo.count} className="input w-20" /></label>
          </div>
          <p className="mt-5 text-sm text-muted">Случайные блюда из категорий:</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {cats.map((c) => (
              <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="promoCategories" value={c.slug} defaultChecked={s.promo.categories.includes(c.slug)} className="accent-burgundy" /> {c.nameRu}</label>
            ))}
          </div>
        </fieldset>
        <Submit />
      </ActionForm>
    </>
  );
}

import { notFound, redirect } from "next/navigation";
import { LandingPage } from "../components/LandingPage";
import { getDictionary } from "../i18n/dictionaries";
import { getLocale, isLocale } from "../i18n/config";

export default async function Home({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const authoring = Array.isArray(query.authoring) ? query.authoring[0] : query.authoring;
  if (query.organ !== undefined || authoring === "1") {
    const forwarded = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) continue;
      for (const entry of Array.isArray(value) ? value : [value]) forwarded.append(key, entry);
    }
    redirect(`/${locale}/explore?${forwarded}`);
  }
  const dictionary = await getDictionary(locale);
  return <LandingPage locale={getLocale(locale)} dictionary={dictionary} />;
}

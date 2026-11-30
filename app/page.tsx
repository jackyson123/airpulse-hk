import Dashboard from "@/components/Dashboard";
import { getAirPulseData } from "@/lib/airpulse";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page() {
  const data = await getAirPulseData();
  return <Dashboard initialData={data} />;
}

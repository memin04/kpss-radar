import { KpssDashboard } from "@/components/KpssDashboard";
import { loadListings } from "@/lib/loadListings";

export default function HomePage() {
  const initialData = loadListings();
  return <KpssDashboard initialData={initialData} />;
}

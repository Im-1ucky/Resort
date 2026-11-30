import { redirect } from "next/navigation";

export async function generateMetadata({ params }) {
  const { id } = await params;

  return {
    title: `Stay ${id}`,
    alternates: {
      canonical: "/",
    },
  };
}

export default function RoomDetailsPage() {
  redirect("/");
}

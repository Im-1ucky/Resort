import { redirect } from "next/navigation";

export const metadata = {
  title: "Rooms & Villas",
  alternates: {
    canonical: "/",
  },
};

export default function RoomsPage() {
  redirect("/");
}

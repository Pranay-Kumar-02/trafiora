import type { Metadata } from "next";
import { DeveloperPage } from "../../components/developer/DeveloperPage";

export const metadata: Metadata = {
  title: "Pranay Kumar Vonamala, developer of Trafiora",
  description: "What the developer of Trafiora works on, other projects, and how to get in touch.",
};

export default function Page() {
  return <DeveloperPage />;
}

import type { Metadata } from "next";
import InviteLanding from "./InviteLanding";

export const metadata: Metadata = {
  title: "모임 초대 | Balearn",
  robots: { index: false },
};

export default function Page() {
  return <InviteLanding />;
}

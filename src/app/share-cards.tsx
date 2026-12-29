import React from "react";
import { Redirect } from "expo-router";
import { buildHref, ROUTES } from "@/navigation/routes";

export default function ShareCardsDeepLinkRedirect() {
  return <Redirect href={buildHref(ROUTES.myShareCards, { from: "deeplink" })} />;
}

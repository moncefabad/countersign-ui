import type { ComponentType } from "react";
import button from "./button";
import input from "./input";
import select from "./select";
import checkbox from "./checkbox";
import tabs from "./tabs";
import dataTable from "./data-table";
import dialog from "./dialog";
import sideDrawer from "./side-drawer";
import tooltip from "./tooltip";
import toast from "./toast";
import badge from "./badge";
import card from "./card";

export const EXAMPLES: Record<string, ComponentType> = {
  button, input, select, checkbox, tabs, "data-table": dataTable, dialog, "side-drawer": sideDrawer, tooltip, toast, badge, card,
};

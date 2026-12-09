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
import decisionBadge from "./decision-badge";
import decisionTimeline from "./decision-timeline";
import explanationCard from "./explanation-card";
import reviewPanel from "./review-panel";
import groupReviewPanel from "./group-review-panel";
import reviewDesk from "./review-desk";
import permissionPanel from "./permission-panel";
import receipt from "./receipt";
import signOffPanel from "./sign-off-panel";
import toolCallCard from "./tool-call-card";
import confidenceIndicator from "./confidence-indicator";
import dataFreshness from "./data-freshness";
import runStatusBanner from "./run-status-banner";
import outageState from "./outage-state";
import diffView from "./diff-view";
import preflightCheck from "./preflight-check";
import metricTile from "./metric-tile";

export const EXAMPLES: Record<string, ComponentType> = {
  button, input, select, checkbox, tabs, "data-table": dataTable, dialog, "side-drawer": sideDrawer, tooltip, toast, badge, card,
  "decision-badge": decisionBadge, "decision-timeline": decisionTimeline, "explanation-card": explanationCard, "review-panel": reviewPanel, "sign-off-panel": signOffPanel, "group-review-panel": groupReviewPanel, "review-desk": reviewDesk, "permission-panel": permissionPanel, "receipt": receipt,
  "tool-call-card": toolCallCard, "confidence-indicator": confidenceIndicator, "data-freshness": dataFreshness, "run-status-banner": runStatusBanner,
  "outage-state": outageState, "diff-view": diffView, "preflight-check": preflightCheck, "metric-tile": metricTile,
};

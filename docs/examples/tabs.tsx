"use client";
import { Tab, Tabs, TabsList, TabsPanel } from "@/registry/countersign/ui/tabs";
import { Example } from "@/docs/site/doc-page";

export default function TabsExamples() {
  return (
    <Example title="Tabs with counts" description="←/→ move between tabs, Home/End jump, Tab enters the panel. Zero-count tabs stay visible and disabled." className="block">
      <Tabs defaultValue="rejected">
        <TabsList aria-label="Run views">
          <Tab value="timeline" label="Timeline" count={500} />
          <Tab value="rejected" label="Rejected" count={2} />
          <Tab value="problems" label="Problems" count={0} disabled />
          <Tab value="raw" label="Raw messages" />
        </TabsList>
        <TabsPanel value="timeline"><p className="text-body-s text-text-secondary">500 steps in order, newest first.</p></TabsPanel>
        <TabsPanel value="rejected"><p className="text-body-s text-text-secondary">2 SELLs rejected by Risk check · max trade size.</p></TabsPanel>
        <TabsPanel value="problems"><p className="text-body-s text-text-secondary">No problems.</p></TabsPanel>
        <TabsPanel value="raw"><p className="text-body-s text-text-secondary">Raw agent messages for run 7f2e.</p></TabsPanel>
      </Tabs>
    </Example>
  );
}

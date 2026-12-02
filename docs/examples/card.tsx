import { Card } from "@/registry/countersign/ui/card";
import { Example } from "@/docs/site/doc-page";

export default function CardExamples() {
  return (
    <Example title="Surfaces" description="Raised for panels (with a shadow in Light), inset for code and raw JSON, base to sit flush. Compact density inside, whatever the page spacing." className="items-stretch">
      <Card surface="raised" title="Explanation" className="w-[320px]"><p className="text-body-s text-text-secondary">Panels and cards sit on raised. Light mode adds the Elevation/Raised shadow.</p></Card>
      <Card surface="inset" title="Raw response" className="w-[320px]"><pre className="text-code-m font-mono text-text-primary">{`{ "status": "succeeded" }`}</pre></Card>
      <Card surface="base" title="Notes" className="w-[320px]"><p className="text-body-s text-text-secondary">Base sits flush with the page, with a subtle border.</p></Card>
    </Example>
  );
}

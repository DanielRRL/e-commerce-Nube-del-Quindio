import assert from "node:assert/strict";
import test from "node:test";
import { serializeJsonLd } from "./json-ld.ts";

test("JSON-LD serialization escapes script-breaking characters", () => {
  const value = {
    name: "</script><script>alert(1)</script>",
    description: "Tom & Jerry < > \u2028 \u2029",
  };
  const serialized = serializeJsonLd(value);

  assert.equal(serialized.includes("</script>"), false);
  assert.equal(serialized.includes("<"), false);
  assert.equal(serialized.includes(">"), false);
  assert.equal(serialized.includes("&"), false);
  assert.deepEqual(JSON.parse(serialized), value);
});

test("JSON-LD serialization keeps normal content valid", () => {
  const value = { "@type": "Product", name: "Colchón Nube", price: 1450000 };
  assert.deepEqual(JSON.parse(serializeJsonLd(value)), value);
});

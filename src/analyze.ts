import { readFileSync, writeFileSync } from "node:fs";
import { analyzeProducts } from "./PersonaAnalyzer";

const productData = JSON.parse(readFileSync("./tmp/productFeed.json", "utf-8"));

const analyzedProducts = await analyzeProducts(productData);

console.log(analyzedProducts);

writeFileSync(
	"./tmp/analyzedProducts.json",
	JSON.stringify(analyzedProducts, null, 2),
);

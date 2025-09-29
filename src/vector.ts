import { LocalIndex } from "vectra";
import { VectorRecommendations } from "./VectorRecomendations";
import { readFileSync } from "node:fs";

const productFeed = JSON.parse(readFileSync("./tmp/productFeed.json", "utf-8"));

const index = new LocalIndex("./tmp/index");

if (!(await index.isIndexCreated())) {
	await index.createIndex();
}

const vectorRecommender = new VectorRecommendations(index);

// for (const product of productFeed) {
// 	vectorRecommender
// 		.generateEmbedding(product.rich_text_description)
// 		.then((vector) => {
// 			console.log("Generated embedding:", vector);
// 			index.upsertItem({
// 				id: product.id, // Use product ID as the unique identifier
// 				vector,
// 				metadata: product,
// 			});
// 		});
// }

vectorRecommender.findSimilar("6379824").then((result) => {
	console.log("Query result:", result);
});

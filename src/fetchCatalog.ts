import { writeFileSync } from "node:fs";

import { parse } from "csv-parse/sync";
import { product_feed_url } from "../config.json" with { type: "json" };

export const fetchProductFeed = () => {
	return fetch(product_feed_url)
		.then((res) => res.text())
		.then((body) => {
			const records = parse(body, {
				delimiter: "\t",
				columns: true,
				skip_empty_lines: true,
				quote: false,
			});

			writeFileSync("tmp/productFeed.json", JSON.stringify(records, null, 2));
			console.log(
				`Fetched and saved ${records.length} products to productFeed.json`,
			);
			return records;
		})
		.catch((err) => {
			console.error("Error fetching or parsing product feed:", err);
		});
};

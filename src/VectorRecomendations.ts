import ollama from "ollama";
import type { LocalIndex } from "vectra";

export class VectorRecommendations {
	index: LocalIndex;
	constructor(index: LocalIndex) {
		this.index = index;
	}

	public async generateEmbedding(text: string): Promise<number[]> {
		try {
			const response = await ollama.embeddings({
				model: "mxbai-embed-large", // Great for product descriptions
				prompt: `Represent this LEGO product for finding similar sets: ${text}`,
			});
			return response.embedding;
		} catch (error) {
			console.error("Error generating embedding:", error);
			throw error;
		}
	}

	async query(text: string) {
		const vector = await this.generateEmbedding(text);
		const results = await this.index.queryItems(vector, text, 30);
		if (results.length > 0) {
			for (const result of results) {
				console.log(
					`[${result.score}] ${result.item.metadata.title} - ${result.item.metadata.link}`,
				);
			}
		} else {
			console.log(`No results found.`);
		}
	}

	async findSimilar(id: string) {
		const item = await this.index.getItem(id);
		const results = await this.index.queryItems(item.vector, "", 5);
		return results;
	}
}

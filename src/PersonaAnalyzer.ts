import ollama from "ollama";
import type {
	LegoPersonaData,
	LegoProduct,
	LegoProductWithPersona,
} from "./types";

export class LegoProductPersonaAnalyzer {
	private model: string = "llama3.2";

	constructor(model?: string) {
		if (model) this.model = model;
	}

	async analyzeLegoProduct(product: LegoProduct): Promise<LegoPersonaData> {
		const priceValue = parseFloat(product.price.replace(/[^\d.]/g, ""));
		const pieceCount = parseInt(product.piece_count) || 0;
		const pricePerPiece =
			pieceCount > 0 ? (priceValue / pieceCount).toFixed(3) : "N/A";

		const prompt = `
Analyze this LEGO® product and create a detailed description for the most likely purchaser.

=== PRODUCT DETAILS ===
Product: ${product.title}
Theme: ${product.web_theme_name}
Interest Category: ${product.web_interest_name}
Product Type: ${product.product_type}
Price: ${product.price}${product.sale_price ? ` (Sale: ${product.sale_price})` : ""}
Age Group: ${product.age_group}
Piece Count: ${product.piece_count}${pieceCount > 0 ? ` (£${pricePerPiece} per piece)` : ""}
Availability: ${product.availability}
${product.pattern ? `Special Flags: ${product.pattern}` : ""}

Short Product Description: ${product.description}

Detailed Product Description: ${product.rich_text_description}

=== ANALYSIS REQUIREMENTS ===
Consider these factors in your analysis:
- Target Audience: Identify if the product appeals to AFOLs (Adult Fans of LEGO), children, parents, collectors, or gift buyers.
- Theme Popularity: Assess how the theme (e.g., Star Wars, City, Friends) influences buyer demographics.
- Price Sensitivity: Evaluate how the price point affects purchasing decisions across different customer segments.
- Building Complexity: Consider how piece count and design complexity impact age appropriateness and buyer interest.
- Gift Potential: Analyze if the product is likely to be purchased as a gift and for what occasions.
- Collection Appeal: Determine if the product is aimed at collectors or display enthusiasts.
- Parental Purchase Behavior: Reflect on how parents might choose this product for their children based on educational value, entertainment, and safety.

=== OUTPUT FORMAT ===

Return as JSON with this exact structure

{
  buyer: "A complete paragraph of at least 300 characters"
}

Focus on realistic insights based on LEGO market research and community behavior do not create names or make assumptions. Do not try to convert prices in to alternate currencys. Do not repeat the name of the product, focus on the buyer - not the product`;

		try {
			const response = await ollama.chat({
				model: this.model,
				messages: [
					{
						role: "user",
						content: prompt,
					},
				],
				format: "json",
				options: {
					temperature: 0.2, // Lower for consistent LEGO market analysis
					num_ctx: 6144,
				},
			});

			const personaData = JSON.parse(
				response.message.content,
			) as LegoPersonaData;
			return personaData;
		} catch (error) {
			console.error("Error analyzing LEGO product:", error);
			throw new Error(`Failed to analyze product ${product.id}: ${error}`);
		}
	}
}

function shuffleArray(array) {
	for (let i = array.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[array[i], array[j]] = [array[j], array[i]];
	}
}

// Usage example with your LEGO data
export async function analyzeProducts(legoProducts: LegoProduct[]) {
	shuffleArray(legoProducts);
	const analyzer = new LegoProductPersonaAnalyzer();
	const analyzedProducts: LegoProductWithPersona[] = [];

	for (const product of legoProducts) {
		console.log(`\n🧱 Analyzing: ${product.title}`);
		console.log(
			`   Theme: ${product.web_theme_name} | Price: ${product.price} | Pieces: ${product.piece_count}`,
		);

		try {
			const persona = await analyzer.analyzeLegoProduct(product);
			const productWithPersona: LegoProductWithPersona = {
				...product,
				persona,
				personaScore: 1.0,
			};

			analyzedProducts.push(productWithPersona);
		} catch (error) {
			console.error(`❌ Failed to analyze ${product.title}:`, error);
		}
	}

	return analyzedProducts;
}

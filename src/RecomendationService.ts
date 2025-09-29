import natural from "natural";

const {
	DiceCoefficient,
	JaroWinklerDistance,
	PorterStemmer,
	TfIdf,
	WordTokenizer,
} = natural;

export interface Product {
	id: string;
	title: string;
	description: string;
	rich_text_description: string;
	age_group: string;
	product_type: string;
	web_theme_name: string;
	web_interest_name: string;
}

export interface UserPersona {
	interests: string[];
	ageGroup: string;
	preferences: string;
	productTypes?: string[];
	themes?: string[];
}

/**
 * A sophisticated product recommendation service that uses natural language processing
 * and multiple similarity algorithms to match user personas with relevant products.
 *
 * This service combines TF-IDF vectorization, cosine similarity, and various string
 * matching algorithms to provide accurate product recommendations based on user
 * preferences, interests, demographics, and product characteristics.
 *
 * ## Usage Patterns
 *
 * **Standard Workflow:**
 * 1. Create service instance
 * 2. Call `preprocessProducts()` to build search index
 * 3. Use `recommendProducts()` for general recommendations
 * 4. Use `advancedRecommendations()` for specialized cases
 *
 * **Method Selection Guide:**
 * - Use `recommendProducts()` for: General e-commerce, content discovery, balanced results
 * - Use `advancedRecommendations()` for: Technical products, exact matching, similarity analysis
 *
 * @example
 * ```typescript
 * const service = new ProductRecommendationService();
 * const products = [...]; // Array of Product objects
 * const userPersona = {
 *   interests: ['gaming', 'technology'],
 *   ageGroup: 'adult',
 *   preferences: 'high-tech gadgets for gaming',
 *   productTypes: ['electronics'],
 *   themes: ['gaming']
 * };
 *
 * // First, preprocess the products to build the search index
 * service.preprocessProducts(products);
 *
 * // Then get recommendations using the primary method
 * const recommendations = service.recommendProducts(userPersona, products, 10);
 *
 * // Or use advanced method for more detailed analysis
 * const advancedRecs = service.advancedRecommendations(userPersona, products, 5);
 * ```
 */
export class ProductRecommendationService {
	private tfidf: any;
	private tokenizer: any;
	private stemmer: typeof PorterStemmer;
	private productTexts: Map<string, string> = new Map();

	constructor() {
		this.tfidf = new TfIdf();
		this.tokenizer = new WordTokenizer();
		this.stemmer = PorterStemmer;
	}

	// Custom Jaccard similarity implementation
	private jaccardSimilarity(tokens1: string[], tokens2: string[]): number {
		const set1 = new Set(tokens1);
		const set2 = new Set(tokens2);

		const intersection = new Set([...set1].filter((x) => set2.has(x)));
		const union = new Set([...set1, ...set2]);

		if (union.size === 0) return 0;
		return intersection.size / union.size;
	}

	// Preprocess text: tokenize, stem, and clean
	private preprocessText(text: string): string {
		const tokens = this.tokenizer.tokenize(text.toLowerCase());
		if (!tokens) return "";

		return tokens
			.filter((token) => token.length > 2) // Remove very short tokens
			.filter((token) => !/^\d+$/.test(token)) // Remove pure numbers
			.map((token) => this.stemmer.stem(token))
			.join(" ");
	}

	/**
	 * Preprocesses and indexes all products for efficient similarity searching.
	 *
	 * This method must be called before using any recommendation functions. It builds
	 * a TF-IDF (Term Frequency-Inverse Document Frequency) index from all product
	 * text content, which enables fast semantic matching between user queries and products.
	 *
	 * The method combines multiple product fields (title, description, categories, etc.)
	 * into a single searchable text representation, applies natural language processing
	 * (tokenization, stemming, cleaning), and builds the mathematical index used for
	 * similarity calculations.
	 *
	 * **When to use:** Call this once after loading your product catalog and before
	 * making any recommendations. If your product catalog changes, call this again
	 * to rebuild the index.
	 *
	 * @param products - Array of Product objects to index for searching
	 *
	 * @example
	 * ```typescript
	 * const service = new ProductRecommendationService();
	 * const products = [
	 *   {
	 *     id: '1',
	 *     title: 'Gaming Laptop',
	 *     description: 'High-performance laptop for gaming',
	 *     rich_text_description: 'Advanced gaming machine with RGB lighting',
	 *     age_group: 'adult',
	 *     product_type: 'electronics',
	 *     web_theme_name: 'gaming',
	 *     web_interest_name: 'technology'
	 *   }
	 * ];
	 *
	 * service.preprocessProducts(products);
	 * // Now ready to make recommendations
	 * ```
	 */
	preprocessProducts(products: Product[]): void {
		products.forEach((product) => {
			// Combine all relevant text fields with weights
			const combinedText = [
				product.title, // Title gets more weight by repeating
				product.title,
				product.description,
				product.rich_text_description,
				product.product_type,
				product.web_theme_name,
				product.web_interest_name,
				product.age_group,
			]
				.filter(Boolean)
				.join(" ");

			const processedText = this.preprocessText(combinedText);
			this.productTexts.set(product.id, processedText);
			this.tfidf.addDocument(processedText);
		});
	}

	// Calculate cosine similarity between two TF-IDF vectors
	private calculateCosineSimilarity(
		docIndex1: number,
		docIndex2: number,
	): number {
		const terms1 = this.tfidf.listTerms(docIndex1);
		const terms2 = this.tfidf.listTerms(docIndex2);

		// Create term-tfidf maps
		const vector1 = new Map(terms1.map((term) => [term.term, term.tfidf]));
		const vector2 = new Map(terms2.map((term) => [term.term, term.tfidf]));

		// Get all unique terms
		const allTerms = new Set([...vector1.keys(), ...vector2.keys()]);

		// Calculate dot product and magnitudes
		let dotProduct = 0;
		let magnitude1 = 0;
		let magnitude2 = 0;

		for (const term of allTerms) {
			const val1 = Number(vector1.get(term) || 0);
			const val2 = Number(vector2.get(term) || 0);

			dotProduct += val1 * val2;
			magnitude1 += val1 * val1;
			magnitude2 += val2 * val2;
		}

		if (magnitude1 === 0 || magnitude2 === 0) return 0;

		return dotProduct / (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));
	}

	/**
	 * Gets product recommendations using TF-IDF and cosine similarity with demographic matching.
	 *
	 * This is the primary recommendation method that provides balanced, accurate results
	 * by combining semantic text similarity with demographic and categorical matching.
	 * It uses TF-IDF vectorization and cosine similarity to find products that match
	 * the user's interests and preferences, then applies additional scoring based on
	 * age group and product type compatibility.
	 *
	 * The scoring algorithm weights different factors:
	 * - Text similarity (70%): How well product descriptions match user interests
	 * - Age compatibility (20%): Whether the product targets the user's age group
	 * - Product type match (10%): Whether the product type aligns with user preferences
	 *
	 * **When to use:** This is your go-to method for most recommendation scenarios.
	 * Use this when you want well-rounded recommendations that consider both content
	 * similarity and user demographics. Best for e-commerce, content platforms, and
	 * general product discovery.
	 *
	 * **Prerequisites:** Must call `preprocessProducts()` first to build the search index.
	 *
	 * @param userPersona - User's interests, preferences, and demographic information
	 * @param products - Array of products to search through (same as used in preprocessProducts)
	 * @param topK - Number of top recommendations to return (default: 5)
	 * @returns Array of recommended products with scores and match breakdowns
	 *
	 * @example
	 * ```typescript
	 * const userPersona = {
	 *   interests: ['gaming', 'high-performance', 'RGB lighting'],
	 *   ageGroup: 'adult',
	 *   preferences: 'Looking for powerful gaming equipment with customizable lighting',
	 *   productTypes: ['electronics', 'gaming'],
	 *   themes: ['gaming', 'technology']
	 * };
	 *
	 * const recommendations = service.recommendProducts(userPersona, products, 10);
	 *
	 * recommendations.forEach(product => {
	 *   console.log(`${product.title}: ${product.score.toFixed(2)}`);
	 *   console.log(`  Text match: ${product.textSimilarity.toFixed(2)}`);
	 *   console.log(`  Age match: ${product.ageMatch.toFixed(2)}`);
	 *   console.log(`  Type match: ${product.typeMatch.toFixed(2)}`);
	 * });
	 * ```
	 */
	recommendProducts(
		userPersona: UserPersona,
		products: Product[],
		topK: number = 5,
	) {
		// Build user query text
		const userQuery = [
			...userPersona.interests,
			userPersona.preferences,
			userPersona.ageGroup,
			...(userPersona.productTypes || []),
			...(userPersona.themes || []),
		].join(" ");

		const processedQuery = this.preprocessText(userQuery);

		// Add query as a temporary document
		const queryIndex = this.tfidf.documents.length;
		this.tfidf.addDocument(processedQuery);

		// Calculate similarities with all products
		const scoredProducts = products.map((product, index) => {
			const similarity = this.calculateCosineSimilarity(queryIndex, index);
			return {
				product,
				similarity,
				// Additional scoring factors
				ageMatch: this.calculateAgeMatch(
					userPersona.ageGroup,
					product.age_group,
				),
				typeMatch: this.calculateTypeMatch(
					userPersona.productTypes || [],
					product.product_type,
				),
			};
		});

		// Remove the temporary query document
		this.tfidf.documents.pop();

		// Sort by combined score (weighted similarity + age match + type match)
		const rankedProducts = scoredProducts
			.map((item) => ({
				...item,
				finalScore:
					item.similarity * 0.7 + item.ageMatch * 0.2 + item.typeMatch * 0.1,
			}))
			.sort((a, b) => b.finalScore - a.finalScore)
			.slice(0, topK);

		return rankedProducts.map((item) => ({
			...item.product,
			score: item.finalScore,
			textSimilarity: item.similarity,
			ageMatch: item.ageMatch,
			typeMatch: item.typeMatch,
		}));
	}

	/**
	 * Gets product recommendations using multiple advanced string similarity algorithms.
	 *
	 * This method uses a combination of three different similarity algorithms to provide
	 * more nuanced matching, especially useful for cases where exact word matching is
	 * important or when dealing with brand names, model numbers, or specialized terminology.
	 *
	 * The algorithm combines:
	 * - Jaccard similarity (40%): Measures overlap between word sets, good for keyword matching
	 * - Dice coefficient (40%): Measures similarity based on bigrams, good for fuzzy matching
	 * - Jaro-Winkler distance (20%): Measures string edit distance, good for typos and variations
	 *
	 * **When to use:** Use this method when you need more granular control over matching
	 * or when working with:
	 * - Product catalogs with many similar items (models, variants)
	 * - Technical products where exact terminology matters
	 * - Cases where users might have typos or use alternative spellings
	 * - When you want detailed similarity breakdowns for analysis
	 *
	 * **Trade-offs:** More computationally intensive than `recommendProducts()`, but provides
	 * more detailed similarity analysis and can handle edge cases better.
	 *
	 * **Prerequisites:** Must call `preprocessProducts()` first to build the search index.
	 *
	 * @param userPersona - User's interests, preferences, and demographic information
	 * @param products - Array of products to search through (same as used in preprocessProducts)
	 * @param topK - Number of top recommendations to return (default: 5)
	 * @returns Array of recommended products with detailed similarity breakdowns
	 *
	 * @example
	 * ```typescript
	 * const userPersona = {
	 *   interests: ['iPhone', '128GB', 'pro max'],
	 *   ageGroup: 'adult',
	 *   preferences: 'Latest iPhone Pro Max with lots of storage'
	 * };
	 *
	 * const recommendations = service.advancedRecommendations(userPersona, products, 5);
	 *
	 * recommendations.forEach(product => {
	 *   console.log(`${product.title}: ${product.score.toFixed(3)}`);
	 *   console.log(`  Jaccard: ${product.breakdown.jaccard.toFixed(3)}`);
	 *   console.log(`  Dice: ${product.breakdown.dice.toFixed(3)}`);
	 *   console.log(`  Jaro-Winkler: ${product.breakdown.jaroWinkler.toFixed(3)}`);
	 * });
	 * ```
	 */
	advancedRecommendations(
		userPersona: UserPersona,
		products: Product[],
		topK: number = 5,
	) {
		const userQuery = [
			...userPersona.interests,
			userPersona.preferences,
			userPersona.ageGroup,
		].join(" ");

		const processedQuery = this.preprocessText(userQuery);
		const queryTokens =
			this.tokenizer.tokenize(processedQuery.toLowerCase()) || [];

		const scoredProducts = products.map((product) => {
			const productText = this.productTexts.get(product.id) || "";
			const productTokens =
				this.tokenizer.tokenize(productText.toLowerCase()) || [];

			// Use Natural's built-in similarity measures
			const diceSim = DiceCoefficient(processedQuery, productText);
			const jaro = JaroWinklerDistance(processedQuery, productText);

			// Custom Jaccard similarity
			const jaccardSim = this.jaccardSimilarity(queryTokens, productTokens);

			// Combine different similarity measures
			const combinedScore = jaccardSim * 0.4 + diceSim * 0.4 + jaro * 0.2;

			return {
				product,
				similarity: combinedScore,
				jaccardSim,
				diceSim,
				jaro,
			};
		});

		return scoredProducts
			.sort((a, b) => b.similarity - a.similarity)
			.slice(0, topK)
			.map((item) => ({
				...item.product,
				score: item.similarity,
				breakdown: {
					jaccard: item.jaccardSim,
					dice: item.diceSim,
					jaroWinkler: item.jaro,
				},
			}));
	}

	// Helper methods remain the same
	private calculateAgeMatch(userAge: string, productAge: string): number {
		if (userAge.toLowerCase() === productAge.toLowerCase()) return 1.0;
		return 0.0;
	}

	private calculateTypeMatch(userTypes: string[], productType: string): number {
		if (userTypes.length === 0) return 0.5;
		return userTypes.some(
			(type) =>
				type.toLowerCase().includes(productType.toLowerCase()) ||
				productType.toLowerCase().includes(type.toLowerCase()),
		)
			? 1.0
			: 0.0;
	}
}

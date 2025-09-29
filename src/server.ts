import express from "express";
import { readFileSync } from "fs";
import { ProductRecommendationService } from "./RecomendationService.js";
import type { Product, UserPersona } from "./RecomendationService.js";

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static("public")); // Serve static files if needed

// Initialize recommendation service and load products
let recommendationService: ProductRecommendationService;
let products: Product[] = [];

/**
 * Initialize the recommendation service with product data
 */
async function initializeService() {
	try {
		console.log("Loading product data...");
		const productData = JSON.parse(
			readFileSync("./tmp/productFeed.json", "utf-8"),
		);
		products = productData;

		console.log(`Loaded ${products.length} products`);

		// Initialize and preprocess products
		recommendationService = new ProductRecommendationService();
		console.log("Preprocessing products for recommendation engine...");
		recommendationService.preprocessProducts(products);
		console.log("Recommendation service initialized successfully!");
	} catch (error) {
		console.error("Failed to initialize recommendation service:", error);
		process.exit(1);
	}
}

// Routes

/**
 * Health check endpoint
 */
app.get("/health", (req, res) => {
	res.json({
		status: "ok",
		productsLoaded: products.length,
		timestamp: new Date().toISOString(),
	});
});

/**
 * Get basic product recommendations
 * Uses the standard TF-IDF + cosine similarity algorithm
 */
app.post("/recommendations", (req, res) => {
	try {
		const {
			userPersona,
			topK = 5,
		}: { userPersona: UserPersona; topK?: number } = req.body;

		// Validate request
		if (!userPersona) {
			return res.status(400).json({
				error: "userPersona is required",
				example: {
					userPersona: {
						interests: ["gaming", "technology"],
						ageGroup: "adult",
						preferences: "high-tech gadgets for gaming",
						productTypes: ["electronics"],
						themes: ["gaming"],
					},
					topK: 10,
				},
			});
		}

		if (!userPersona.interests || !Array.isArray(userPersona.interests)) {
			return res.status(400).json({
				error: "userPersona.interests must be an array of strings",
			});
		}

		if (!userPersona.ageGroup || !userPersona.preferences) {
			return res.status(400).json({
				error: "userPersona.ageGroup and userPersona.preferences are required",
			});
		}

		const recommendations = recommendationService.recommendProducts(
			userPersona,
			products,
			Math.min(topK, 50), // Cap at 50 recommendations
		);

		res.json({
			success: true,
			userPersona,
			totalProducts: products.length,
			recommendationsCount: recommendations.length,
			recommendations: recommendations.map((product) => ({
				id: product.id,
				title: product.title,
				description: product.description,
				product_type: product.product_type,
				age_group: product.age_group,
				web_theme_name: product.web_theme_name,
				web_interest_name: product.web_interest_name,
				scores: {
					overall: Number(product.score.toFixed(3)),
					textSimilarity: Number(product.textSimilarity.toFixed(3)),
					ageMatch: Number(product.ageMatch.toFixed(3)),
					typeMatch: Number(product.typeMatch.toFixed(3)),
				},
			})),
		});
	} catch (error) {
		console.error("Error generating recommendations:", error);
		res.status(500).json({
			error: "Internal server error while generating recommendations",
			message: error instanceof Error ? error.message : "Unknown error",
		});
	}
});

/**
 * Get advanced product recommendations
 * Uses multiple similarity algorithms with detailed breakdowns
 */
app.post("/recommendations/advanced", (req, res) => {
	try {
		const {
			userPersona,
			topK = 5,
		}: { userPersona: UserPersona; topK?: number } = req.body;

		// Validate request (same as above)
		if (
			!userPersona ||
			!userPersona.interests ||
			!userPersona.ageGroup ||
			!userPersona.preferences
		) {
			return res.status(400).json({
				error:
					"Invalid userPersona. Required fields: interests (array), ageGroup (string), preferences (string)",
			});
		}

		const recommendations = recommendationService.advancedRecommendations(
			userPersona,
			products,
			Math.min(topK, 50),
		);

		res.json({
			success: true,
			userPersona,
			totalProducts: products.length,
			recommendationsCount: recommendations.length,
			algorithm: "Advanced (Jaccard + Dice + Jaro-Winkler)",
			recommendations: recommendations.map((product) => ({
				id: product.id,
				title: product.title,
				description: product.description,
				product_type: product.product_type,
				age_group: product.age_group,
				web_theme_name: product.web_theme_name,
				web_interest_name: product.web_interest_name,
				scores: {
					overall: Number(product.score.toFixed(3)),
					breakdown: {
						jaccard: Number(product.breakdown.jaccard.toFixed(3)),
						dice: Number(product.breakdown.dice.toFixed(3)),
						jaroWinkler: Number(product.breakdown.jaroWinkler.toFixed(3)),
					},
				},
			})),
		});
	} catch (error) {
		console.error("Error generating advanced recommendations:", error);
		res.status(500).json({
			error: "Internal server error while generating advanced recommendations",
			message: error instanceof Error ? error.message : "Unknown error",
		});
	}
});

/**
 * Get all products (with optional filtering)
 */
app.get("/products", (req, res) => {
	try {
		const { limit = 100, offset = 0, product_type, age_group } = req.query;

		let filteredProducts = products;

		// Apply filters
		if (product_type) {
			filteredProducts = filteredProducts.filter((p) =>
				p.product_type
					.toLowerCase()
					.includes(String(product_type).toLowerCase()),
			);
		}

		if (age_group) {
			filteredProducts = filteredProducts.filter((p) =>
				p.age_group.toLowerCase().includes(String(age_group).toLowerCase()),
			);
		}

		// Apply pagination
		const startIndex = Number(offset);
		const endIndex = startIndex + Number(limit);
		const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

		res.json({
			success: true,
			total: filteredProducts.length,
			offset: startIndex,
			limit: Number(limit),
			products: paginatedProducts.map((product) => ({
				id: product.id,
				title: product.title,
				description: product.description,
				product_type: product.product_type,
				age_group: product.age_group,
				web_theme_name: product.web_theme_name,
				web_interest_name: product.web_interest_name,
			})),
		});
	} catch (error) {
		console.error("Error retrieving products:", error);
		res.status(500).json({
			error: "Internal server error while retrieving products",
			message: error instanceof Error ? error.message : "Unknown error",
		});
	}
});

/**
 * API documentation endpoint
 */
app.get("/", (req, res) => {
	res.json({
		name: "Product Recommendation API",
		version: "1.0.0",
		description: "AI-powered product recommendation service",
		endpoints: {
			"GET /health": "Health check and service status",
			"GET /products":
				"Get all products with optional filtering (?product_type=electronics&age_group=adult&limit=10&offset=0)",
			"POST /recommendations": "Get standard product recommendations",
			"POST /recommendations/advanced":
				"Get advanced recommendations with detailed similarity breakdowns",
		},
		exampleRequest: {
			url: "/recommendations",
			method: "POST",
			body: {
				userPersona: {
					interests: ["gaming", "technology", "high-performance"],
					ageGroup: "adult",
					preferences: "Looking for powerful gaming equipment",
					productTypes: ["electronics"],
					themes: ["gaming"],
				},
				topK: 10,
			},
		},
	});
});

// Error handling middleware
app.use(
	(
		err: Error,
		req: express.Request,
		res: express.Response,
		next: express.NextFunction,
	) => {
		console.error("Unhandled error:", err);
		res.status(500).json({
			error: "Internal server error",
			message: err.message,
		});
	},
);

// Start server
async function startServer() {
	await initializeService();

	app.listen(port, () => {
		console.log(
			`🚀 Product Recommendation API server running at http://localhost:${port}`,
		);
		console.log(`📊 Loaded ${products.length} products`);
		console.log(`📖 API documentation available at http://localhost:${port}`);
		console.log("\n🔥 Try these endpoints:");
		console.log(`   GET  http://localhost:${port}/health`);
		console.log(`   GET  http://localhost:${port}/products?limit=5`);
		console.log(`   POST http://localhost:${port}/recommendations`);
		console.log(`   POST http://localhost:${port}/recommendations/advanced`);
	});
}

startServer().catch(console.error);

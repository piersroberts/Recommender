import { fetchProductFeed } from "./fetchCatalog";
import {
	ProductRecommendationService,
	type Product,
	type UserPersona,
} from "./RecomendationService";

const productsPromise = fetchProductFeed();
const recommendationService = new ProductRecommendationService();

productsPromise.then((products: Product[]) => {
	recommendationService.preprocessProducts(products);

	const userPersona: UserPersona = {
		interests: ["nintendo", "gaming", "technology"],
		ageGroup: "adults",
		preferences: "nintendo",
		productTypes: [],
		themes: [],
	};

	const recommendations = recommendationService.recommendProducts(
		userPersona,
		products,
		5,
	);

	console.log("Recommendations:", recommendations);
});

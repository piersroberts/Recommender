export interface LegoProduct {
	id: string;
	title: string;
	description: string;
	google_product_category: string;
	product_type: string;
	price: string;
	sale_price?: string;
	brand: string;
	age_group: string;
	piece_count: string;
	web_theme_name: string;
	web_interest_name: string;
	rich_text_description: string;
	availability: string;
	global_launch_date?: string;
	pattern?: string;
}

export interface LegoPersonaData {
	demographics: {
		ageRange: string;
		parentalRole: string; // "Parent", "Grandparent", "Gift giver", "Adult fan"
		incomeLevel: string;
		lifestyle: string;
	};
	legoExperience: {
		experienceLevel: string; // "Beginner", "Intermediate", "Advanced", "AFOL"
		collectionFocus: string[];
		buildingFrequency: string;
	};
	childProfile?: {
		childAge: string;
		interests: string[];
		skillLevel: string;
	};
	interests: string[];
	painPoints: string[];
	motivations: string[];
	shoppingBehavior: string[];
	compatibleThemes: string[];
	relatedProducts: string[];
}

export interface LegoProductWithPersona extends LegoProduct {
	persona: LegoPersonaData;
	personaScore: number;
}

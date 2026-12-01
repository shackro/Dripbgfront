const RESTAURANT_ID = "47da0aad-679c-48b4-91e7-ef38d92c8ad0";

const categoryData = [
  ["cat001", "Single Classic Burgers", "🍔"],
  ["cat002", "Double Classic Burgers", "🍔"],
  ["cat003", "Drip Crunch Chicken", "🍗"],
  ["cat004", "Signature Burgers", "🍔"],
  ["cat005", "Wings", "🍗"],
  ["cat006", "Fries & Loaded Fries", "🍟"],
  ["cat007", "Sides & Snacks", "🍿"],
  ["cat008", "Kids' Meals", "🧒"],
  ["cat009", "Combos & Deals", "🍱"],
  ["cat010", "Waffles", "🧇"],
  ["cat011", "Milkshakes", "🥤"],
  ["cat012", "Mojitos", "🍹"],
  ["cat013", "Other Drinks", "🥤"],
].map(([documentId, name, icon_emoji], index) => ({
  id: index + 1,
  documentId,
  name,
  icon_emoji,
  sort_order: index + 1,
  restaurant_id: RESTAURANT_ID,
}));

const categoriesByName = new Map(categoryData.map((category) => [category.name, category]));

const CATEGORY_PRICES = {
  "Single Classic Burgers": 900,
  "Double Classic Burgers": 1100,
  "Drip Crunch Chicken": 1100,
  "Signature Burgers": 1450,
  Wings: 1100,
  "Fries & Loaded Fries": 600,
  "Sides & Snacks": 650,
  "Kids' Meals": 900,
  "Combos & Deals": 2000,
  Waffles: 750,
  Milkshakes: 750,
  Mojitos: 650,
  "Other Drinks": 450,
};

function getMenuPrice(categoryName, name, samplePrice) {
  if (Number.isFinite(samplePrice)) return samplePrice;
  if (categoryName === "Fries & Loaded Fries" && /loaded/i.test(name)) return 1100;
  if (categoryName === "Combos & Deals" && /duo|groupchat/i.test(name)) return 2850;
  return CATEGORY_PRICES[categoryName] ?? null;
}

const CATEGORY_IMAGES = {
  "Single Classic Burgers": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
  "Double Classic Burgers": "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
  "Drip Crunch Chicken": "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80",
  "Signature Burgers": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
  Wings: "https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=800&q=80",
  "Fries & Loaded Fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80",
  "Sides & Snacks": "https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=800&q=80",
  "Kids' Meals": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
  "Combos & Deals": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
  Waffles: "https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=800&q=80",
  Milkshakes: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80",
  Mojitos: "https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=800&q=80",
  "Other Drinks": "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=800&q=80",
};

const productData = [
  ["Smash Burger", "Single Classic Burgers", 650, "Smashed beef patty, melted cheese, lettuce, tomato, caramelized onions, pickles, and house drip sauce.", "best_seller"],
  ["Drip Chicken Burger", "Single Classic Burgers", 700, "Grilled peri-peri chicken, melted cheese, lettuce, tomato, caramelized onions, pickles, and drip sauce."],
  ["Smokin' Burger", "Single Classic Burgers", 750, "Beef patty, smoky BBQ sauce, melted cheese, crispy onion rings, lettuce, tomato, and pickles."],
  ["Falafel Burger", "Single Classic Burgers", null, "Golden fried falafel patty, smooth hummus, jalapeños, and marinated onions.", null, true],

  ["Double Smash Burger", "Double Classic Burgers", 850, "Two smashed beef patties, double cheese, lettuce, tomato, caramelized onions, pickles, and drip sauce.", "best_seller"],
  ["All In Burger", "Double Classic Burgers", 900, "Beef patty and grilled peri-peri chicken fillet with two slices of cheese and signature toppings."],
  ["Double Drip Chicken Burger", "Double Classic Burgers", 900, "Two grilled peri-peri chicken fillets, double cheese, lettuce, tomato, and drip sauce."],
  ["The Big Smokin' Burger", "Double Classic Burgers", 950, "Two beef patties, smoky BBQ sauce, cheese, onion rings, fried egg, lettuce, tomato, and pickles."],

  ["Crunch Burger", "Drip Crunch Chicken", null, "Crispy house-seasoned chicken fillet with lettuce, tomato, and slaw."],
  ["Honey Glazed Crunch Burger", "Drip Crunch Chicken", null, "Crispy chicken burger finished with a sweet honey glaze."],
  ["Mango Habanero Crunch Burger", "Drip Crunch Chicken", null, "Crispy chicken burger with sweet-heat mango habanero glaze.", null, false, "hot"],
  ["Buffalo Crunch Burger", "Drip Crunch Chicken", null, "Crispy chicken burger tossed in buffalo sauce.", null, false, "hot"],
  ["Extra Spicy Buffalo Crunch Burger", "Drip Crunch Chicken", null, "Crispy chicken burger with extra-spicy buffalo sauce.", null, false, "hot"],
  ["BBQ Crunch Burger", "Drip Crunch Chicken", null, "Crispy chicken burger coated in smoky BBQ glaze."],
  ["Spicy Pineapple Sweet Chilli Crunch Burger", "Drip Crunch Chicken", null, "Crispy chicken burger with pineapple sweet chilli glaze.", null, false, "hot"],
  ["Tikka Crunch Burger", "Drip Crunch Chicken", null, "Crispy chicken burger finished with tikka seasoning."],

  ["Hawaiian Burger", "Signature Burgers", null, "Beef patty with charred pineapple, smoky BBQ sauce, cheese, and fresh greens."],
  ["Mushroom Burger", "Signature Burgers", null, "Beef patty with sautéed mushrooms, melted cheese, and crispy onion rings."],
  ["Carnivore Burger", "Signature Burgers", null, "Two beef patties, Halal macon, fried egg, jalapeños, cheese, caramelized onions, lettuce, tomato, and drip sauce."],

  ["Classic Fried Wings (6 pieces)", "Wings", null, "Six seasoned, crispy fried wings."],
  ["BBQ Wings (6 pieces)", "Wings", null, "Six wings tossed in smoky BBQ sauce."],
  ["Pineapple Sweet Chilli Wings (6 pieces)", "Wings", null, "Six wings coated in pineapple sweet chilli sauce."],
  ["Mango Habanero Wings (6 pieces)", "Wings", null, "Six wings tossed in mango habanero sauce.", null, false, "hot"],
  ["Honey Glazed Wings (6 pieces)", "Wings", null, "Six wings finished with a sweet honey glaze."],
  ["Tikka Wings (6 pieces)", "Wings", null, "Six wings tossed with tikka seasoning."],

  ["Boring Fries", "Fries & Loaded Fries", null, "Classic salted fries.", null, true],
  ["Peri-Peri Fries", "Fries & Loaded Fries", null, "Fries tossed in peri-peri seasoning.", null, true],
  ["Washawasha Fries", "Fries & Loaded Fries", null, "Fries dusted with fiery house seasoning.", null, true, "hot"],
  ["Cheese Fries", "Fries & Loaded Fries", null, "Crispy fries topped with cheese sauce.", null, true],
  ["Beef Loaded Fries", "Fries & Loaded Fries", null, "Fries topped with seasoned beef, cheese sauce, and drip sauces."],
  ["Chicken Loaded Fries", "Fries & Loaded Fries", null, "Fries topped with chicken, cheese sauce, and drip sauces."],
  ["Combo Loaded Fries", "Fries & Loaded Fries", null, "Loaded fries with beef and chicken toppings, cheese sauce, and sauces."],
  ["Carnivore Loaded Fries", "Fries & Loaded Fries", null, "Loaded fries with beef, Halal macon, jalapeños, and cheese sauce."],

  ["Chicken Popcorn", "Sides & Snacks", null, "Crispy chicken popcorn pieces."],
  ["Onion Rings", "Sides & Snacks", null, "Golden onion rings with a dipping sauce.", null, true],
  ["Coleslaw", "Sides & Snacks", null, "Fresh, creamy coleslaw.", null, true],
  ["Lil Drip Box", "Kids' Meals", null, "Mini burger or honey chicken popcorn, fries, a drink, and a toy."],

  ["Kinza Meal Combo", "Combos & Deals", 1150, "Smash Burger or Drip Chicken Burger with peri-peri fries and a Kinza soda.", null, false, null, ["Burger of choice", "Peri-peri fries", "Kinza soda"]],
  ["Combos Reloaded", "Combos & Deals", null, "Beef or chicken loaded fries paired with a mojito or lemonade. Price varies by branch and ordering channel.", null, false, null, ["Beef or chicken loaded fries", "Mojito or lemonade"]],
  ["Drip Popcorn Combo Box", "Combos & Deals", 1395, "Chicken popcorn, Washawasha fries, coleslaw, a milkshake, and two dipping sauces.", null, false, null, ["Chicken popcorn", "Washawasha fries", "Coleslaw", "Milkshake", "Two dipping sauces"]],
  ["Drip Chicken Combo", "Combos & Deals", 1600, "Drip Chicken Burger with peri-peri fries and a basil drink."],
  ["Double Smash Combo", "Combos & Deals", 1950, "Double Smash Burger with peri-peri fries and a basil drink."],
  ["Twende Na Wawili", "Combos & Deals", 3400, "Choose two All In Burgers, two Double Drip Chicken Burgers, or one of each, with peri-peri fries."],
  ["That Deadly Duo", "Combos & Deals", null, "Smash Burger, Drip Chicken Burger, chicken loaded fries, coleslaw, and two drinks."],
  ["The Groupchat Feast", "Combos & Deals", null, "Double Smash, All In, Smash, and Drip Chicken burgers, two fries, two coleslaws, and four drinks."],

  ["Lotus Waffle", "Waffles", null, "Waffle topped with Lotus Biscoff spread and biscuit crumbs.", null, true],
  ["Twix Waffle", "Waffles", null, "Waffle topped with caramel, chocolate, and Twix pieces.", null, true],
  ["Banatella Waffle", "Waffles", null, "Waffle topped with banana slices and chocolate-hazelnut spread.", null, true],
  ["VIP Waffle", "Waffles", null, "A loaded signature waffle.", null, true],

  ["Vanilla Milkshake", "Milkshakes", 650, "Large vanilla milkshake.", null, true],
  ["Strawberry Milkshake", "Milkshakes", 650, "Large strawberry milkshake.", null, true],
  ["Chocolate Milkshake", "Milkshakes", null, "Large chocolate milkshake.", null, true],
  ["Oreo Milkshake", "Milkshakes", 800, "Large Oreo milkshake.", null, true],
  ["Twix Milkshake", "Milkshakes", 800, "Large Twix milkshake.", null, true],
  ["Snickers Milkshake", "Milkshakes", 800, "Large Snickers milkshake.", null, true],
  ["Espresso Milkshake", "Milkshakes", 800, "Large espresso milkshake.", null, true],
  ["Lotus Biscoff Milkshake", "Milkshakes", 1000, "Large Lotus Biscoff milkshake.", null, true],

  ["Lime Mojito", "Mojitos", 650, "Refreshing lime mojito.", null, true],
  ["Passion Mojito", "Mojitos", 650, "Refreshing passion fruit mojito.", null, true],
  ["Strawberry Mojito", "Mojitos", 650, "Refreshing strawberry mojito.", null, true],
  ["Blue Lagoon Mojito", "Mojitos", 650, "Refreshing Blue Lagoon mojito.", null, true],

  ["Sodas", "Other Drinks", null, "Ask your branch for the available soda flavors.", null, true],
  ["Kinza Sodas", "Other Drinks", null, "Ask your branch for the available Kinza flavors.", null, true],
  ["Basil Seed Drinks", "Other Drinks", null, "Ask your branch for available basil seed drink flavors.", null, true],
  ["Lemonades", "Other Drinks", null, "Ask your branch for the available lemonade flavors.", null, true],
  ["Iced Coffee", "Other Drinks", null, "Chilled iced coffee.", null, true],
  ["Water", "Other Drinks", null, "Bottled water. Ask your branch for size and price.", null, true],
  ["Vimto Sparkling", "Other Drinks", null, "Sparkling Vimto drink.", null, true],
];

export const categories = categoryData;

export const menuItems = productData.map(([
  name,
  categoryName,
  price,
  description,
  badge = null,
  vegetarian = false,
  spiceLevel = null,
  inclusionLabels = [],
], index) => {
  const category = categoriesByName.get(categoryName);
  const id = index + 2001;
  return {
    id,
    documentId: `item${id}`,
    is_demo: true,
    name,
    description,
    price: getMenuPrice(categoryName, name, price),
    is_available: true,
    status_badge: badge,
    spice_level: spiceLevel,
    is_halal: true,
    is_vegetarian: vegetarian,
    is_vegan: false,
    restaurant_id: RESTAURANT_ID,
    category: {
      documentId: category.documentId,
      name: category.name,
      sort_order: category.sort_order,
    },
    inclusions: inclusionLabels.map((label) => ({ label })),
    suggested_addons: [],
    image: {
      url: CATEGORY_IMAGES[categoryName],
      label: "Menu preview",
      alternative_text: name,
    },
    images: [{
      url: CATEGORY_IMAGES[categoryName],
      label: "Menu preview",
      alternative_text: name,
    }],
  };
});

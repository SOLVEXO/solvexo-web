# Phase 3: Liquid parity on real themes (started 2026-12-23)

Tool: `solvexo-api/scripts/liquid-parity-report.ts` renders real Shopify themes through Solvexo's engine with a richer sample set (24 products with 4 variants and photos, blog, article, page) and reports, per page, whether it renders, its size, "Liquid error" text, and missing shopper markers. Pure render, no browser, no database. Only three free Shopify themes are public on GitHub (Dawn, Horizon, Skeleton); others (Craft, Sense...) need their ZIPs from the Shopify theme store.

## Bugs found and fixed (api commit "Liquid: real image_tag ...")
1. `image_tag` took its first argument as alt text, so every named argument (`class`, `loading`, `width`, `sizes`, `widths`...) turned into the alt text (`alt="loading,lazy"` in Horizon) and every theme image lost its class, size and srcset. Now a real implementation: named arguments become attributes, `widths` builds a srcset where the host can resize (Cloudinary, Pexels), event handlers and odd attribute names are refused.
2. A snippet rendered with `{% render %}` could not see `section`, `settings`, `shop`, `product`... (liquidjs isolates render scope). Shopify shows those to snippets. Dawn's product media gallery uses `section.id` and `product.media` without being passed them, so the gallery was empty. The global objects and the current section/block are now handed to snippets as liquid globals. Dawn's product page now renders its photos.
3. Static blocks (`{% content_for "block", id: "x" %}`) took their children from the raw block map, which is an object, so `{% content_for "blocks" %}` fell back to the whole section's blocks: every Horizon product card rendered the filters block (and the card) again, 25 times. A block now only ever renders its own children.
4. Shopify prints a section's `{% stylesheet %}`/`{% javascript %}` once per page; here every block copy printed its own (1,176 style tags). Identical inline style/script blocks of 300+ characters are now printed once. Horizon collection page: 11.4 MB -> 2.0 MB of HTML.
5. Regression tests added (5 in total) in `theme-package.compat.spec.ts`; all `themes/liquid` specs pass on the mini runner (12 in that file, 32 in the folder).

6. Horizon product page: static blocks outside the section's block order (product-details and its children) now take their children from the template map, so the variant picker and the add-to-cart form render. Render limits raised (8 s, 32 MB) because real product cards are heavy.
7. `{% content_for 'block', id:, type:, text: article.title %}`: extra named arguments are now variables inside the block, and a block setting that reads `closest.*` is worked out per use. Horizon blog cards show their titles.
8. `/collections` is the list-collections page and `collections` is a real collections object (iterates every collection, `collections.handle`, `collections.all`). Before, the collection list page used the page template and looped over nothing.

9. `{% block 'name', arg: value %}...{% endblock %}` (Skeleton composes every page this way; liquidjs's own layout `block` tag silently did something else, so Skeleton pages were empty shells) renders blocks/name.liquid with the arguments and the enclosed markup as `content`. `{% partial %}` prints its body. Skeleton home page: 15 KB -> 52 KB.
10. Filters added: format_code, money_amount, unit_price_with_measurement, standard_event_data (small honest object, not Shopify's private format), applicable_disclosures (empty list). The compatibility report no longer lists endblock/endpartial.

## Result after the fixes (sample data, 41 liquid specs pass)
| Theme | Pages that render with all shopper markers | Unsupported filters / tags |
|---|---|---|
| Dawn | 10 of 10 | none |
| Horizon | 10 of 10 (collection 2 MB, product form and variant picker present) | none apart from a report false positive on a `||` in a comment-like block (`section`) |
| Skeleton | 10 of 10 | none |

## Next
- Side-by-side screenshots: render the saved HTML (scripts/liquid-parity-report.ts --out) in a browser next to the real Shopify demo stores and list visual differences.
- Real products from a live store instead of sample data; theme JavaScript behaviour in a browser; `/collections` on a Liquid storefront must also be routed by the web app (check liquidStorefrontRouting).
- More themes need their ZIPs from the Shopify theme store (Craft, Sense, Refresh...).

## Dawn side-by-side with the real demo store (2026-12-24)
Rendered Dawn through the engine and compared product, collection and cart at 1440 px with `theme-dawn-demo.myshopify.com` (same fonts, header, grid, spacing: structure is identical). Differences found and fixed:
1. Variant picker: Dawn reads `product.options_with_values[].values` as option-value objects (`.available`, `.selected`, `.product_url`, printed as the name). We gave plain strings, so every option looked sold out and none was selected. `liquid-shopify-objects.util.ts` now builds Shopify `product_option` objects (`selected_value` too).
2. `{{ form | payment_button }}` printed nothing, so no "Buy it now". It now prints a full-width button (`name="buy-now"`); the bridge sends `buyNow` and the storefront goes straight to checkout after adding.
3. `cart == empty` was never true (liquidjs only calls an object empty when it has no own keys), so an empty cart showed the table layout. An empty cart now hides its keys (still readable), so Dawn shows "Your cart is empty".
Still different (data, not engine): the real demo has menus, a logo, real photos, Price/Color filters and "You may also like"; the sample store has none of these. Collection filters (`collection.filters`) are still only Availability: real Price and Color filters need the engine to build them from products.

## Horizon side-by-side with the real demo (2026-12-24)
Horizon (newer Shopify theme) keeps its colours in a `color_palette` setting and many settings point at it (`"{{ settings.color_palette.color3 }}"`); colour objects must also print `.rgb` / `.rgba`. We had none of these, so variant pills, inputs and buttons had no colours (`rgb()` empty). Fixed in `liquid-shopify-filters.util.ts`: `color_palette` becomes a list readable by name, settings that point at other settings resolve, colour objects have own `rgb` ("r, g, b") and `rgba` fields. Result: variant pills with a selected state, input borders. Also: a `localization` object (one language, one country) so the empty language/country selector is hidden; Google Fonts also load for font pickers set inside sections.
Still different on the Horizon product page: "Add to cart" renders as an outlined button, the real demo shows it black and filled (button style variables come from a scheme/block style we do not resolve yet); no Shop Pay button (not applicable); the real demo's home page is custom content, ours shows the theme's default sections (data, not engine).
Not done: collection filters/sorting (`collection.filters`, `sort_options`) need server-side filtering of the product list; real demo of Skeleton; theme JavaScript in a browser.

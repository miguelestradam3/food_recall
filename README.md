# Food Recall Explorer

A small, responsive web app for exploring current U.S. food recall notices from the FDA and USDA. Search and filter notices, review recall details, and follow links to official notices.

## Features

- Search by product, brand, company, hazard, reason, or allergen.
- Filter by recall class or agency.
- Browse results 10 recalls at a time with pagination.
- Expand a recall card to see additional details, including allergens, lot codes, and recommended actions when provided.
- Open the linked official notice for more information.
- Responsive layout with loading, error, and no-results states.

## Run locally

This is a static site and has no build step or package dependencies. Serve the project directory with any local web server. For example, if Python is installed:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a browser. The app requests its recall data from the remote API, so an internet connection is required.

## Data and attribution

Recall data is loaded from the [Daily Food Recalls API](https://dailyfoodrecalls.com/api/recalls.json). Data is licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). The app is independent and is not affiliated with the FDA or USDA. Verify details against the official notice linked from each recall.

## Project files

- `index.html` — page structure and CDN stylesheet references.
- `styles.css` — visual design, responsive layout, and component styles.
- `app.js` — API request, search and filters, recall cards, and pagination.

## License

The project source is released into the public domain. See [LICENSE](LICENSE). The recall data has its own CC BY 4.0 license as described above.

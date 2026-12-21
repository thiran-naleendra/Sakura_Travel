# Performance checks

Mobile Lighthouse 12.8.2, headless Chrome 159, simulated throttling, local Apache with the project .htaccess. These are lab measurements. Production hosting, device and network conditions will affect field results.

| Page | Performance | SEO | Accessibility | LCP (s) | CLS | Transferred bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| English home before | 79 | 100 | 100 | 4.391 | 0 | 927916 |
| English home | 98 | 100 | 100 | 2.256 | 0 | 330510 |
| Japanese home | 95 | 100 | 100 | 2.930 | 0 | 414170 |
| English tours | 98 | 100 | 100 | 2.405 | 0 | 316055 |
| English gallery | 99 | 100 | 100 | 2.205 | 0 | 599273 |

The Japanese homepage row gives medians from three runs, with LCP ranging from 2.930 to 3.081 seconds. Other rows use one run each. Only the Japanese homepage missed the 2.5 second LCP target in this sample. Recheck it on the production domain using cold and warm caches. Review font transfer and hero render delay first.

## Maintaining the optimizations

- Shared CSS sources are reset, variables, components, responsive, animations and style. Run `./tools/build-css.ps1` from PowerShell after editing these files to refresh assets/css/site.css. Page-specific styles stay separate.
- Keep the WebP fallback alongside AVIF sources. When changing slides, update both homepage preloads, picture candidates and assets/js/home.js together. Desktop and portrait versions use different crops.
- Poppins Latin and Noto Sans JP are served locally. Japanese files are glyph subsets. New characters fall back to installed Japanese fonts. Refresh the subsets and matching unicode ranges when substantially changing Japanese content. Keep the bundled font licenses.
- Leaflet 1.9.4 is loaded locally on map visibility. The map tiles still require access to OpenStreetMap.
- Apache revalidates HTML and data. Asset caching lasts one day for CSS and JavaScript and 30 days for fonts and images. Rename changed assets or purge caches when releasing an immediate update. Use synchronized deployment to avoid mixed versions.
- Keep the audit reports, tools and docs outside the public web root.

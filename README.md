# Book registry site (fictional)

## Change the organization seal
1. Put your image (PNG or SVG, transparent background works best) in the assets/ folder, e.g. assets/seal.png
2. In books.json, edit the line "logo": "assets/seal.png"

## Change names and text
Edit the "site" section in books.json.

## Add a book
1. Put the PDF in the books/ folder.
2. Add an entry to "books" (remember the comma between entries):
   {"id":"short-name","title":"Book title","code":"XBR-002","level":"SECRET","summary":"One line","file":"books/file.pdf","cover":""}
   - id may only use a-z, digits and -
   - leave cover empty to use page 1 of the PDF, or set "assets/cover1.jpg" to use your own image

## Replace a PDF
Upload a new file with the same name over the old one in books/.

## Reading mode
Page 1 (cover) and the last page show alone. All pages between show as two-page spreads. Click or swipe the left/right side to turn pages. On narrow screens (phones) one page shows at a time.
Use an even number of pages and the same page size for every page. If the page count is odd, the back cover is blank.

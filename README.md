# clcltr

Everyday calculators on one page, written as plain sentences.

**Use it: https://clcltr.github.io**

- Percentages: a percentage of a number, one number as a share of another, and percentage change
- Discount
- Tip and split, with shares that add up to the exact cent
- Units: length, weight, temperature, volume (US and UK), area, speed and data
- Days between two dates, and adding days to a date
- Loan payment estimate

The maths uses exact fractions, so `0.1 + 0.2` style errors never reach the screen. Answers are rounded only for display, and the page says so when that happens. Every calculation has a link that reopens it.

## Good to know

- Money is rounded to the nearest cent, with halves rounded up.
- Use a point for decimals. `1,234.50` works, and `1,5` gets a message instead of a guess.
- What you type goes into the page address after `#`. Browsers don't send that part to the server, but it stays in your browser history and in any link you share.
- Dates use the Gregorian calendar and cover the years 1600 to 9999.
- The loan figure assumes a fixed rate, equal monthly payments and no fees. It is an estimate, not financial advice.

## Develop

```sh
npm test        # needs Node 20 or later
npm start       # http://localhost:8000
```

`fraction.js` handles exact numbers and `core.js` holds the calculators. Neither uses the DOM.

## License

MIT

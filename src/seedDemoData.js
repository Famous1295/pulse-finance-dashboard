// Generates realistic-looking sample transactions across the last 3 months
// so the dashboard has something meaningful to show the moment it's opened.
// Dates are computed relative to "today," so the demo always looks current
// no matter when someone clones and runs this.

const fmt = (d) => d.toISOString().slice(0, 10)
const daysAgo = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return fmt(d)
}
const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const pick = (min, max) => Math.round(min + Math.random() * (max - min))

export function generateDemoTransactions() {
  const tx = []
  const add = (daysBack, type, category, amount, note, subcategory = '') => {
    tx.push({ id: genId(), type, category, subcategory, amount, date: daysAgo(daysBack), note })
  }

  // Spread activity across the last ~95 days (roughly 3 months)
  for (let m = 0; m < 3; m++) {
    const base = m * 30

    // Income
    add(base + 2, 'income', 'clinic_income', pick(9000, 22000), 'Patient consultations & procedures')
    add(base + 9, 'income', 'clinic_income', pick(8000, 18000), 'Patient consultations & procedures')
    add(base + 16, 'income', 'clinic_income', pick(9000, 20000), 'Patient consultations & procedures')
    add(base + 23, 'income', 'clinic_income', pick(10000, 24000), 'Patient consultations & procedures')
    add(base + 5, 'income', 'rental_income', pick(24000, 30000), 'Shop rent — Tenant A')
    add(base + 5, 'income', 'rental_income', pick(15000, 20000), 'Flat rent — Tenant B')

    // Clinic bills
    add(base + 4, 'expense', 'clinic_bills', pick(3000, 9000), 'Medical supplies & consumables')
    add(base + 12, 'expense', 'clinic_bills', pick(1500, 5000), 'Equipment maintenance')
    add(base + 20, 'expense', 'clinic_bills', pick(2000, 6000), 'Clinic electricity & staff wages')

    // House
    add(base + 3, 'expense', 'house', pick(2000, 6000), 'Groceries')
    add(base + 10, 'expense', 'house', pick(1200, 3500), 'Electricity bill')
    add(base + 17, 'expense', 'house', pick(800, 2500), 'Household repairs')
    add(base + 25, 'expense', 'house', pick(1500, 4000), 'Groceries & essentials')

    // Vehicle
    add(base + 6, 'expense', 'vehicle', pick(1500, 4000), 'Fuel & servicing', 'Car')
    add(base + 14, 'expense', 'vehicle', pick(300, 900), 'Petrol', 'Activa')
    add(base + 21, 'expense', 'vehicle', pick(400, 1100), 'Petrol', 'Bike')

    // Son's expense
    add(base + 8, 'expense', 'son', pick(3000, 9000), "Tuition fees")
    add(base + 18, 'expense', 'son', pick(500, 2500), 'School supplies & books')

    // Misc
    add(base + 11, 'expense', 'misc', pick(300, 2000), 'Miscellaneous household spend')
    add(base + 27, 'expense', 'misc', pick(200, 1500), 'Miscellaneous household spend')
  }

  // A few entries from today and yesterday so the "Today" strip isn't empty
  add(0, 'income', 'clinic_income', pick(3000, 8000), "Today's consultations")
  add(0, 'expense', 'house', pick(300, 1200), 'Groceries')
  add(1, 'expense', 'vehicle', pick(300, 800), 'Petrol', 'Activa')

  return tx
}

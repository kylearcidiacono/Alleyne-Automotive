export const firstVehicleYear = 1886;
export const latestVehicleYear = () => new Date().getFullYear() + 1;

export const readField = (form, key) => {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

export function readVehicle(form) {
  const fields = ['intent', 'make', 'model', 'year', 'transmission', 'fuel', 'engine', 'colour'];
  return Object.fromEntries(fields.map(field => [field, readField(form, field)]));
}

export function validVehicle(vehicle) {
  const { intent, make, model, year, transmission, fuel, engine, colour } = vehicle;
  const unspecified = intent === 'Buy or source a car' ? 'No preference' : 'Not sure';
  const realYear = /^\d{4}$/.test(year) && Number(year) >= firstVehicleYear && Number(year) <= latestVehicleYear();

  return ['Buy or source a car', 'Sell my car', 'Part exchange my car'].includes(intent)
    && make.length > 0 && make.length <= 80
    && model.length > 0 && model.length <= 80
    && (realYear || year === unspecified)
    && ['Manual', 'Automatic', unspecified].includes(transmission)
    && ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'Other', unspecified].includes(fuel)
    && engine.length > 0 && engine.length <= 40
    && colour.length > 0 && colour.length <= 80;
}

export function formatVehicle(vehicle) {
  return [
    `Enquiry type: ${vehicle.intent}`,
    `Make: ${vehicle.make}`,
    `Model: ${vehicle.model}`,
    `Year: ${vehicle.year}`,
    `Transmission: ${vehicle.transmission}`,
    `Fuel type: ${vehicle.fuel}`,
    `Engine size: ${vehicle.engine}`,
    `Colour: ${vehicle.colour}`
  ].join('\n');
}

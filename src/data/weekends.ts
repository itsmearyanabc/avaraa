/** Road distances are rounded. Nights are how long we would go for, not a rule. */
export interface WeekendPick {
  to: string;
  km: number;
  hours: number;
  by: "Road" | "Train" | "Night bus" | "Flight" | "Ferry";
  nights: number;
}
export const weekends: Record<string, WeekendPick[]> = {
  delhi: [
    { to: "rishikesh", km: 240, hours: 6, by: "Road", nights: 2 },
    { to: "kasol", km: 520, hours: 12, by: "Night bus", nights: 2 },
    { to: "udaipur", km: 665, hours: 12, by: "Train", nights: 2 },
    { to: "manali", km: 535, hours: 13, by: "Night bus", nights: 3 },
  ],
  mumbai: [
    { to: "alibaug", km: 95, hours: 2.5, by: "Ferry", nights: 1 },
    { to: "goa", km: 590, hours: 11, by: "Train", nights: 2 },
    { to: "udaipur", km: 750, hours: 1.5, by: "Flight", nights: 2 },
  ],
  bengaluru: [
    { to: "coorg", km: 250, hours: 6, by: "Road", nights: 2 },
    { to: "hampi", km: 340, hours: 7, by: "Night bus", nights: 2 },
    { to: "pondicherry", km: 310, hours: 6.5, by: "Road", nights: 2 },
    { to: "gokarna", km: 485, hours: 10, by: "Night bus", nights: 2 },
  ],
  hyderabad: [
    { to: "hampi", km: 375, hours: 7.5, by: "Night bus", nights: 2 },
    { to: "goa", km: 660, hours: 1.5, by: "Flight", nights: 2 },
    { to: "gokarna", km: 640, hours: 13, by: "Night bus", nights: 3 },
  ],
  pune: [
    { to: "alibaug", km: 145, hours: 3.5, by: "Road", nights: 1 },
    { to: "goa", km: 450, hours: 9, by: "Night bus", nights: 2 },
    { to: "hampi", km: 560, hours: 11, by: "Road", nights: 3 },
  ],
  chennai: [
    { to: "pondicherry", km: 155, hours: 3.5, by: "Road", nights: 1 },
    { to: "varkala", km: 800, hours: 15, by: "Train", nights: 3 },
    { to: "coorg", km: 590, hours: 11, by: "Road", nights: 3 },
  ],
  kolkata: [
    { to: "darjeeling", km: 615, hours: 12, by: "Train", nights: 3 },
    { to: "meghalaya", km: 1050, hours: 4.5, by: "Flight", nights: 3 },
    { to: "andaman", km: 1300, hours: 2.5, by: "Flight", nights: 4 },
  ],
};

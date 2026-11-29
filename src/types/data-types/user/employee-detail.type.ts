export interface EmployeeDetail {
  id: string;
  userId: string;

  designation: string | null;
  joinDate: string;

  baseSalary: number;

  nidNumber: string | null;
  birthCertificateNumber: string | null;
  address: string | null;
  emergencyContact: string | null;

  user?: import("./user.type").User | import("./salary-record.type").SalaryUserSummary | null;

  createdAt: string;
  updatedAt: string;
}

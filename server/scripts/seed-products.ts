import { db } from "../db";
import { products, productCategories } from "@shared/schema";
import { eq } from "drizzle-orm";
import logger from '../utils/logger';

const log = logger.child({ module: 'seed-products' });

function padItemCode(code: string): string {
  if (/^\d+$/.test(code)) {
    return code.padStart(4, '0');
  }
  return code;
}

function extractDiameterInfo(description: string): { inches: string | null; mm: number | null } {
  const mmMatch = description.match(/(\d+)\s*mm/i);
  const inchMatch = description.match(/(\d+(?:\s*\d*\/\d+)?)"|\((\d+(?:\s*\d*\/\d+)?)"\)/);
  
  let mm: number | null = null;
  let inches: string | null = null;
  
  if (mmMatch) {
    mm = parseInt(mmMatch[1]);
  }
  
  if (inchMatch) {
    inches = (inchMatch[1] || inchMatch[2]) + '"';
  }
  
  return { inches, mm };
}

interface ProductEntry {
  item: string;
  price: number;
  description: string;
  category: string;
}

const AIRPIPE_PRODUCTS_2026: ProductEntry[] = [
  { item: "A921", price: 934.60, description: "200 mm to 150 mm (8\" to 6\") Reducing Connector", category: "Connectors" },
  { item: "A912", price: 1578.44, description: "200 mm to 150 mm (8\" to 6\") Reducing Lateral Tee", category: "Connectors" },
  { item: "A907", price: 1495.37, description: "200 mm to 150 mm (8\" to 6\") Reducing Tee", category: "Connectors" },
  { item: "A812", price: 1495.37, description: "200 mm to 100 mm (8\" to 4\") Reducing Lateral Tee", category: "Connectors" },
  { item: "A807", price: 1412.29, description: "200 mm to 100 mm (8\" to 4\") Reducing Tee", category: "Connectors" },
  { item: "A707", price: 1329.22, description: "200 mm to 80 mm (8\" to 3\") Reducing Tee", category: "Connectors" },
  { item: "A607", price: 1246.14, description: "200 mm to 63 mm (8\" to 2 1/2\") Reducing Tee", category: "Connectors" },
  { item: "A510", price: 623.07, description: "200 mm to 50 mm (8\" to 2\") Straight Quick Drop", category: "Connectors" },
  { item: "A410", price: 623.07, description: "200 mm to 40 mm (8\" to 1 1/2\") Straight Quick Drop", category: "Connectors" },
  { item: "A210", price: 623.07, description: "200 mm to 25 mm (8\" to 1\") Quick Drop", category: "Connectors" },
  { item: "A199", price: 192.95, description: "200 mm (8\") Pipe to 3/4\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "A170", price: 1246.14, description: "200 mm (8\") ANSI Aluminum Flange", category: "Flange connectors" },
  { item: "A122", price: 33.23, description: "200 mm (8\") Metal Pipe Hanger", category: "Accessories" },
  { item: "A099", price: 192.95, description: "200 mm (8\") Pipe to 1/2\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "A062", price: 1796.42, description: "200 mm (8\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "A061", price: 1796.42, description: "200 mm (8\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "A055", price: 2723.80, description: "200 mm (8\") Braided Metal Flex Hose (L=33\")", category: "Flexible hoses" },
  { item: "A051", price: 2159.98, description: "200 mm (8\") Butterfly Valve (Pre-assembled)", category: "Valves" },
  { item: "A009", price: 1744.60, description: "200 mm (8\") Equal Lateral Tee", category: "Connectors" },
  { item: "A006", price: 664.60, description: "200 mm (8\") End Cap", category: "Connectors" },
  { item: "A005", price: 1661.52, description: "200 mm (8\") Equal Tee", category: "Connectors" },
  { item: "A004", price: 1079.98, description: "200 mm (8\") Equal 45° Elbow", category: "Connectors" },
  { item: "A003", price: 1038.45, description: "200 mm (8\") Equal 90° Elbow", category: "Connectors" },
  { item: "A002", price: 342.42, description: "200 mm (8\") Equal Union Connector", category: "Connectors" },
  { item: "A000", price: 1796.42, description: "200 mm (8\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "9871", price: 498.46, description: "150 mm to 100 mm (6\" to 4\") Reducing Alum. Flange", category: "Flange connectors" },
  { item: "9821", price: 472.12, description: "150 mm to 100 mm (6\" to 4\") Reducing Connector", category: "Connectors" },
  { item: "9812", price: 749.70, description: "150 mm to 100 mm (6\" to 4\") Reducing Lateral Tee", category: "Connectors" },
  { item: "9807", price: 797.53, description: "150 mm to 100 mm (6\" to 4\") Reducing Tee", category: "Connectors" },
  { item: "9779", price: 269.70, description: "150 mm (6\") ANSI Flange to 3\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "9770", price: 513.31, description: "150 mm (6\") to 3\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "9721", price: 560.76, description: "150 mm to 80 mm (6\" to 3\") Reducing Connector", category: "Connectors" },
  { item: "9712", price: 830.76, description: "150 mm to 80 mm (6\" to 3\") Reducing Lateral Tee", category: "Connectors" },
  { item: "9707", price: 830.76, description: "150 mm to 80 mm (6\" to 3\") Reducing Tee", category: "Connectors" },
  { item: "9679", price: 269.70, description: "150 mm (6\") ANSI Flange to 2 1/2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "9670", price: 513.31, description: "150 mm (6\") to 2 1/2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "9607", price: 789.21, description: "150 mm to 63 mm (6\" to 2 1/2\") Reducing Tee", category: "Connectors" },
  { item: "9579", price: 269.70, description: "150 mm (6\") ANSI Flange to 2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "9570", price: 513.31, description: "150 mm (6\") to 2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "9510", price: 255.35, description: "150 mm to 50 mm (6\" to 2\") Straight Quick Drop", category: "Connectors" },
  { item: "9479", price: 269.70, description: "150 mm (6\") ANSI Flange to 1 1/2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "9470", price: 513.31, description: "150 mm (6\") to 1 1/2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "9410", price: 255.35, description: "150 mm to 40 mm (6\" to 1 1/2\") Straight Quick Drop", category: "Connectors" },
  { item: "9279", price: 277.23, description: "150 mm (6\") ANSI Flange to 1\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "9210", price: 255.35, description: "150 mm to 25 mm (6\" to 1\") Quick Drop", category: "Connectors" },
  { item: "9199", price: 109.98, description: "150 mm (6\") Pipe to 3/4\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "9170", price: 623.07, description: "150 mm (6\") ANSI Aluminum Flange", category: "Flange connectors" },
  { item: "9122", price: 31.15, description: "150 mm (6\") Metal Pipe Hanger", category: "Accessories" },
  { item: "9110", price: 238.33, description: "150 mm to 20 mm (6\" to 3/4\") Quick Drop", category: "Connectors" },
  { item: "9099", price: 109.98, description: "150 mm (6\") Pipe to 1/2\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "9062", price: 885.24, description: "150 mm (6\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "9061", price: 885.24, description: "150 mm (6\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "9055", price: 1361.90, description: "150 mm (6\") Braided Metal Flex Hose (L=30\")", category: "Flexible hoses" },
  { item: "9051", price: 1361.90, description: "150 mm (6\") Butterfly Valve (Pre-assembled)", category: "Valves" },
  { item: "9011", price: 255.35, description: "150 mm to 1/2\" Female NPT Quick Drop", category: "Connectors" },
  { item: "9009", price: 823.63, description: "150 mm (6\") Equal Lateral Tee", category: "Connectors" },
  { item: "9006", price: 486.87, description: "150 mm (6\") End Cap", category: "Connectors" },
  { item: "9005", price: 893.08, description: "150 mm (6\") Equal Tee", category: "Connectors" },
  { item: "9004", price: 486.87, description: "150 mm (6\") Equal 45° Elbow", category: "Connectors" },
  { item: "9003", price: 581.54, description: "150 mm (6\") Equal 90° Elbow", category: "Connectors" },
  { item: "9002-T", price: 1080.33, description: "6\" Transair to 6\" AIRpipe Pipe Transition", category: "Connectors" },
  { item: "9002", price: 187.26, description: "150 mm (6\") Equal Union Connector", category: "Connectors" },
  { item: "9000", price: 885.24, description: "150 mm (6\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "8844", price: 376.15, description: "Tools Master Jaw Head", category: "Tools" },
  { item: "8771", price: 442.61, description: "100 mm to 80 mm (4\" to 3\") Reducing Alum. Flange", category: "Flange connectors" },
  { item: "8750", price: 4.06, description: "Aluminum Adapter: 1/2\" Male NPT to 3/8\" Female NPT", category: "Connectors" },
  { item: "8721", price: 365.54, description: "100 mm to 80 mm (4\" to 3\") Reducing Connector", category: "Connectors" },
  { item: "8712", price: 539.99, description: "100 mm to 80 mm (4\" to 3\") Reducing Lateral Tee", category: "Connectors" },
  { item: "8707", price: 519.22, description: "100 mm to 80 mm (4\" to 3\") Reducing Tee", category: "Connectors" },
  { item: "8671", price: 442.61, description: "100 mm to 63 mm (4\" to 2 1/2\") Reducing Alum. Flange", category: "Flange connectors" },
  { item: "8670", price: 356.69, description: "100 mm (4\") to 2 1/2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "8650", price: 4.54, description: "Aluminum Adapter: 3/4\" Male NPT to 1/2\" Male NPT", category: "Connectors" },
  { item: "8621", price: 365.54, description: "100 mm to 63 mm (4\" to 2 1/2\") Reducing Connector", category: "Connectors" },
  { item: "8607", price: 477.69, description: "100 mm to 63 mm (4\" to 2 1/2\") Reducing Tee", category: "Connectors" },
  { item: "8579", price: 169.19, description: "100 mm (4\") ANSI Flange to 2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "8570", price: 369.65, description: "100 mm (4\") to 2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "8550", price: 8.51, description: "Aluminum Adapter: 1\" Male NPT to 1/2\" Female NPT", category: "Connectors" },
  { item: "8507", price: 456.91, description: "100 mm to 50 mm (4\" to 2\") Reducing Tee", category: "Connectors" },
  { item: "8479", price: 169.19, description: "100 mm (4\") ANSI Flange to 1 1/2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "8470", price: 343.72, description: "100 mm (4\") to 1 1/2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "8450", price: 3.41, description: "Aluminum Adapter: 1/2\" Male NPT to 1/4\" Male NPT", category: "Connectors" },
  { item: "8410", price: 153.21, description: "100 mm to 40 mm (4\" to 1 1/2\") Straight Quick Drop", category: "Connectors" },
  { item: "8350", price: 11.35, description: "Aluminum Adapter: 1/4\" Male NPT to 1/2\" Female NPT", category: "Connectors" },
  { item: "8284", price: 8.10, description: "3/8\" Male NPT Automotive Nipple", category: "Tools" },
  { item: "8250", price: 8.51, description: "Aluminum Adapter: 3/4\" Male to 1/2\" Female NPT", category: "Connectors" },
  { item: "8210", price: 153.21, description: "100 mm to 25 mm (4\" to 1\") Quick Drop", category: "Connectors" },
  { item: "8199", price: 103.17, description: "100 mm (4\") Pipe to 3/4\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "8184", price: 8.10, description: "3/8\" Male NPT Industrial (ISO B) Nipple", category: "Tools" },
  { item: "8170", price: 442.61, description: "100 mm (4\") ANSI Aluminum Flange", category: "Flange connectors" },
  { item: "8155", price: 1361.90, description: "100 mm (4\") 30° Rubber Flex Hose (L=74.80\")", category: "Flexible hoses" },
  { item: "8150", price: 15.88, description: "Aluminum Adapter: 1\" Male NPT to 3/4\" Male NPT", category: "Connectors" },
  { item: "8122", price: 23.87, description: "100 mm (4\") Metal Pipe Hanger", category: "Accessories" },
  { item: "8110", price: 153.21, description: "100 mm to 20 mm (4\" to 3/4\") Quick Drop", category: "Connectors" },
  { item: "8099", price: 103.17, description: "100 mm (4\") Pipe to 1/2\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "8062", price: 408.57, description: "100 mm (4\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "8061", price: 408.57, description: "100 mm (4\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "8055", price: 851.19, description: "100 mm (4\") SS304 Braided Flex Hose (L=25.98\")", category: "Flexible hoses" },
  { item: "8051", price: 1116.76, description: "100 mm (4\") Butterfly Valve (Pre-assembled)", category: "Valves" },
  { item: "8022", price: 16.34, description: "100 mm (4\") Pipe Clip", category: "Accessories" },
  { item: "8011", price: 153.21, description: "100 mm to 1/2\" Female NPT Quick Drop", category: "Connectors" },
  { item: "8009", price: 524.33, description: "100 mm (4\") Equal Lateral Tee", category: "Connectors" },
  { item: "8006", price: 249.22, description: "100 mm (4\") End Cap", category: "Connectors" },
  { item: "8005", price: 602.30, description: "100 mm (4\") Equal Tee", category: "Connectors" },
  { item: "8004", price: 386.30, description: "100 mm (4\") Equal 45° Elbow", category: "Connectors" },
  { item: "8003", price: 373.83, description: "100 mm (4\") Equal 90° Elbow", category: "Connectors" },
  { item: "8002", price: 91.92, description: "100 mm (4\") Equal Union Connector", category: "Connectors" },
  { item: "8000", price: 408.57, description: "100 mm (4\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "7871", price: 408.57, description: "80 mm (3\") Flange to 100 mm (4\") Pipe", category: "Flange connectors" },
  { item: "7844", price: 376.15, description: "Tools 200 mm Jaw (Requires Master Jaw Head for Lugging Machine)", category: "Tools" },
  { item: "7719", price: 199.38, description: "80 mm (3\") to 3\" Female NPT Adapter", category: "Connectors" },
  { item: "7717", price: 199.38, description: "80 mm (3\") to 3\" Male NPT Adapter", category: "Connectors" },
  { item: "7679", price: 125.64, description: "80 mm (3\") ANSI Flange to 2 1/2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "7671", price: 408.57, description: "80 mm to 63 mm (3\" to 2 1/2\") Reducing Alum. Flange", category: "Flange connectors" },
  { item: "7670", price: 211.42, description: "80 mm (3\") to 2 1/2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "7650", price: 64.86, description: "Aluminum Adapter: 3\" Male NPT to 2 1/2\" Female NPT", category: "Connectors" },
  { item: "7621", price: 315.69, description: "80 mm to 63 mm (3\" to 2 1/2\") Reducing Connector", category: "Connectors" },
  { item: "7617", price: 199.38, description: "80 mm (3\") to 2 1/2\" Male NPT Adapter", category: "Connectors" },
  { item: "7607", price: 353.07, description: "80 mm to 63 mm (3\" to 2 1/2\") Reducing Tee", category: "Connectors" },
  { item: "7579", price: 125.64, description: "80 mm (3\") ANSI Flange to 2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "7570", price: 211.42, description: "80 mm (3\") to 2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "7550", price: 79.44, description: "Aluminum Adapter: 3\" Male NPT to 2\" Female NPT", category: "Connectors" },
  { item: "7521", price: 270.00, description: "80 mm to 50 mm (3\" to 2\") Reducing Connector", category: "Connectors" },
  { item: "7507", price: 344.77, description: "80 mm to 50 mm (3\" to 2\") Reducing Tee", category: "Connectors" },
  { item: "7479", price: 125.64, description: "80 mm (3\") ANSI Flange to 1 1/2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "7470", price: 211.42, description: "80 mm (3\") to 1 1/2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "7450", price: 81.06, description: "Aluminum Adapter: 3\" Male NPT to 1 1/2\" Female NPT", category: "Connectors" },
  { item: "7407", price: 365.54, description: "80 mm to 40 mm (3\" to 1 1/2\") Reducing Tee", category: "Connectors" },
  { item: "7279", price: 133.93, description: "80 mm (3\") ANSI Flange to 1\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "7270", price: 179.00, description: "80 mm (3\") to 1\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "7250", price: 89.57, description: "Aluminum Adapter: 3\" Male NPT to 1\" Female NPT", category: "Connectors" },
  { item: "7210", price: 107.66, description: "80 mm to 25 mm (3\" to 1\") Quick Drop", category: "Connectors" },
  { item: "7199", price: 94.69, description: "80 mm (3\") Pipe to 3/4\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "7170", price: 373.55, description: "80 mm (3\") ANSI Aluminum Flange", category: "Flange connectors" },
  { item: "7155", price: 934.60, description: "80 mm (3\") 30° Rubber Flex Hose (L=82\"): Blue", category: "Flexible hoses" },
  { item: "7122", price: 20.75, description: "80 mm (3\") Metal Pipe Hanger", category: "Accessories" },
  { item: "7111", price: 94.69, description: "80 mm to 3/4\" Female NPT Quick Drop", category: "Connectors" },
  { item: "7110", price: 115.44, description: "80 mm to 20 mm (3\" to 3/4\") Quick Drop", category: "Connectors" },
  { item: "7099", price: 94.69, description: "80 mm (3\") Pipe to 1/2\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "7062", price: 272.38, description: "80 mm (3\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "7061", price: 272.38, description: "80 mm (3\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "7055", price: 726.92, description: "80 mm (3\") Braided Metal Flex Hose (L=28\")", category: "Flexible hoses" },
  { item: "7051", price: 850.86, description: "80 mm (3\") Butterfly Valve (Pre-assembled)", category: "Valves" },
  { item: "7022", price: 11.67, description: "80 mm (3\") Pipe Clip", category: "Accessories" },
  { item: "7011", price: 107.66, description: "80 mm to 1/2\" Female NPT Quick Drop", category: "Connectors" },
  { item: "7009", price: 498.46, description: "80 mm (3\") Equal Lateral Tee", category: "Connectors" },
  { item: "7006", price: 186.92, description: "80 mm (3\") End Cap", category: "Connectors" },
  { item: "7005", price: 456.91, description: "80 mm (3\") Equal Tee", category: "Connectors" },
  { item: "7004", price: 278.30, description: "80 mm (3\") Equal 45° Elbow", category: "Connectors" },
  { item: "7003", price: 270.00, description: "80 mm (3\") Equal 90° Elbow", category: "Connectors" },
  { item: "7002-T", price: 539.92, description: "3\" Transair to 3\" AIRpipe Pipe Transition", category: "Connectors" },
  { item: "7002", price: 83.01, description: "80 mm (3\") Equal Union Connector", category: "Connectors" },
  { item: "7000", price: 272.38, description: "80 mm (3\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "6844", price: 376.15, description: "Tools 150 mm Jaw (Requires Master Jaw Head for Lugging Machine)", category: "Tools" },
  { item: "6771", price: 498.46, description: "63 mm (2 1/2\") Flange to 80 mm (3\") Pipe", category: "Flange connectors" },
  { item: "6619", price: 166.16, description: "63 mm (2 1/2\") to 2 1/2\" Female NPT Adapter", category: "Connectors" },
  { item: "6617", price: 166.16, description: "63 mm (2 1/2\") to 2 1/2\" Male NPT Adapter", category: "Connectors" },
  { item: "6579", price: 119.55, description: "63 mm (2 1/2\") ANSI Flange to 2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "6570", price: 214.01, description: "63 mm (2 1/2\") to 2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "6550", price: 56.75, description: "Aluminum Adapter: 2 1/2\" Male NPT to 2\" Female NPT", category: "Connectors" },
  { item: "6521", price: 207.68, description: "63 mm to 50 mm (2 1/2\" to 2\") Reducing Connector", category: "Connectors" },
  { item: "6517", price: 166.15, description: "63 mm (2 1/2\") to 2\" Male NPT Adapter", category: "Connectors" },
  { item: "6507", price: 332.30, description: "63 mm to 50 mm (2 1/2\" to 2\") Reducing Tee", category: "Connectors" },
  { item: "6479", price: 119.55, description: "63 mm (2 1/2\") ANSI Flange to 1 1/2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "6421", price: 169.47, description: "63 mm to 40 mm (2 1/2\" to 1 1/2\") Reducing Connector", category: "Connectors" },
  { item: "6407", price: 332.30, description: "63 mm to 40 mm (2 1/2\" to 1 1/2\") Reducing Tee", category: "Connectors" },
  { item: "6352", price: 367.19, description: "63 mm (2 1/2\") Pipe to 2 1/2\" Male NPT Ball Valve (Locking)", category: "Valves" },
  { item: "6279", price: 131.51, description: "63 mm (2 1/2\") ANSI Flange to 1\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "6270", price: 214.01, description: "63 mm (2 1/2\") to 1\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "6250", price: 48.64, description: "Aluminum Adapter: 2 1/2\" Male NPT to 1\" Male NPT", category: "Connectors" },
  { item: "6210", price: 70.04, description: "63 mm to 25 mm (2 1/2\" to 1\") Quick Drop", category: "Connectors" },
  { item: "6199", price: 75.23, description: "63 mm (2 1/2\") Pipe to 3/4\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "6170", price: 373.84, description: "63 mm (2 1/2\") ANSI Aluminum Flange", category: "Flange connectors" },
  { item: "6155", price: 747.68, description: "63 mm (2 1/2\") 30° Rubber Flex Hose (L=60\"): Blue", category: "Flexible hoses" },
  { item: "6122", price: 15.56, description: "63 mm (2 1/2\") Metal Pipe Hanger", category: "Accessories" },
  { item: "6111", price: 75.23, description: "63 mm to 3/4\" Female NPT Quick Drop", category: "Connectors" },
  { item: "6110", price: 75.23, description: "63 mm to 20 mm (2 1/2\" to 3/4\") Quick Drop", category: "Connectors" },
  { item: "6099", price: 75.23, description: "63 mm (2 1/2\") Pipe to 1/2\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "6070", price: 1068.24, description: "63 mm (2 1/2\") Braided Metal Flex Hose (L=28\") with ANSI Aluminum Flange - PREVOST", category: "Flexible hoses" },
  { item: "6062", price: 231.52, description: "63 mm (2 1/2\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "6061", price: 231.52, description: "63 mm (2 1/2\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "6055", price: 623.06, description: "63 mm (2 1/2\") Braided Metal Flex Hose (L=28\")", category: "Flexible hoses" },
  { item: "6052", price: 502.61, description: "63 mm (2 1/2\") Pipe Quick Connect Ball Valve (Locking)", category: "Valves" },
  { item: "6051", price: 564.92, description: "63 mm (2 1/2\") Butterfly Valve (Pre-assembled)", category: "Valves" },
  { item: "6022", price: 9.40, description: "63 mm (2 1/2\") Pipe Clip", category: "Accessories" },
  { item: "6011", price: 75.23, description: "63 mm to 1/2\" Female NPT Quick Drop", category: "Connectors" },
  { item: "6009", price: 290.76, description: "63 mm (2 1/2\") Equal Lateral Tee", category: "Connectors" },
  { item: "6006", price: 95.54, description: "63 mm (2 1/2\") End Cap", category: "Connectors" },
  { item: "6005", price: 207.68, description: "63 mm (2 1/2\") Equal Tee", category: "Connectors" },
  { item: "6004", price: 186.92, description: "63 mm (2 1/2\") Equal 45° Elbow", category: "Connectors" },
  { item: "6003", price: 166.15, description: "63 mm (2 1/2\") Equal 90° Elbow", category: "Connectors" },
  { item: "6002-T", price: 279.02, description: "2 1/2\" Transair to 2 1/2\" AIRpipe Pipe Transition", category: "Connectors" },
  { item: "6002", price: 71.34, description: "63 mm (2 1/2\") Equal Union Connector", category: "Connectors" },
  { item: "6000", price: 231.52, description: "63 mm (2 1/2\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "5844", price: 376.14, description: "Tools 100 mm Jaw (Requires Master Jaw Head for Lugging Machine)", category: "Tools" },
  { item: "5579", price: 93.75, description: "50 mm (2\") ANSI Flange to 2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "5570", price: 136.41, description: "50 mm (2\") to 2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "5552", price: 233.90, description: "50 mm (2\") Pipe to 2\" One-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "5531", price: 37.39, description: "Aluminum Adapter: 2\" Male to 2\" Male NPT", category: "Connectors" },
  { item: "5519", price: 102.14, description: "50 mm (2\") to 2\" Female NPT Adapter", category: "Connectors" },
  { item: "5517", price: 102.14, description: "50 mm (2\") to 2\" Male NPT Adapter", category: "Connectors" },
  { item: "5515", price: 119.17, description: "50 mm (2\") to 2\" Male NPT Elbow", category: "Connectors" },
  { item: "5513", price: 119.17, description: "50 mm (2\") to 2\" Female NPT Elbow", category: "Connectors" },
  { item: "5450", price: 32.43, description: "Aluminum Adapter: 2\" Male NPT to 1 1/2\" Female NPT", category: "Connectors" },
  { item: "5421", price: 102.14, description: "50 mm to 40 mm (2\" to 1 1/2\") Reducing Connector", category: "Connectors" },
  { item: "5417", price: 102.14, description: "50 mm (2\") to 1 1/2\" Male NPT Adapter", category: "Connectors" },
  { item: "5407", price: 170.24, description: "50 mm to 40 mm (2\" to 1 1/2\") Reducing Tee", category: "Connectors" },
  { item: "5352", price: 231.30, description: "50 mm (2\") Pipe to 2\" Male NPT Ball Valve (Locking)", category: "Valves" },
  { item: "5221", price: 115.76, description: "50 mm to 25 mm (2\" to 1\") Reducing Connector", category: "Connectors" },
  { item: "5210", price: 68.10, description: "50 mm to 25 mm (2\" to 1\") Quick Drop", category: "Connectors" },
  { item: "5207", price: 170.24, description: "50 mm to 25 mm (2\" to 1\") Reducing Tee", category: "Connectors" },
  { item: "5199", price: 58.86, description: "50 mm (2\") Pipe to 3/4\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "5155", price: 476.67, description: "50 mm (2\") 30° Rubber Flex Hose (L=58\"): Blue", category: "Flexible hoses" },
  { item: "5122", price: 11.92, description: "50 mm (2\") Metal Pipe Hanger", category: "Accessories" },
  { item: "5111", price: 68.10, description: "50 mm to 3/4\" Female NPT Quick Drop", category: "Connectors" },
  { item: "5110", price: 66.11, description: "50 mm to 20 mm (2\" to 3/4\") Quick Drop", category: "Connectors" },
  { item: "5099", price: 58.86, description: "50 mm (2\") Pipe to 1/2\" Female NPT Straight Quick Drop", category: "Connectors" },
  { item: "5073", price: 221.32, description: "2\" NPT Double Female Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "5062", price: 187.27, description: "50 mm (2\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "5061", price: 187.27, description: "50 mm (2\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "5055", price: 408.57, description: "50 mm (2\") Rubber Flex Hose (L=25\"): Blue", category: "Flexible hoses" },
  { item: "5052", price: 243.20, description: "50 mm (2\") Pipe Quick Connect Ball Valve (Locking)", category: "Valves" },
  { item: "5050", price: 40.53, description: "Aluminum Adapter: 2\" Male NPT to 1\" Female NPT", category: "Connectors" },
  { item: "5022", price: 5.95, description: "50 mm (2\") Pipe Clip", category: "Accessories" },
  { item: "5011", price: 68.10, description: "50 mm to 1/2\" Female NPT Quick Drop", category: "Connectors" },
  { item: "5006", price: 65.55, description: "50 mm (2\") End Cap", category: "Connectors" },
  { item: "5005", price: 123.04, description: "50 mm (2\") Equal Tee", category: "Connectors" },
  { item: "5004", price: 104.87, description: "50 mm (2\") Equal 45° Elbow", category: "Connectors" },
  { item: "5003", price: 96.19, description: "50 mm (2\") Equal 90° Elbow", category: "Connectors" },
  { item: "5002", price: 51.08, description: "50 mm (2\") Equal Union Connector", category: "Connectors" },
  { item: "5000", price: 187.27, description: "50 mm (2\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "4950", price: 34.05, description: "Aluminum Adapter: 1 1/2\" Male NPT to 1\" Female NPT", category: "Connectors" },
  { item: "4844", price: 376.14, description: "Tools 80 mm Jaw (Requires Master Jaw Head for Lugging Machine)", category: "Tools" },
  { item: "4517", price: 142.35, description: "40 mm (1 1/2\") to 2\" Male NPT Adapter", category: "Connectors" },
  { item: "4479", price: 62.26, description: "40 mm (1 1/2\") ANSI Flange to 1 1/2\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "4470", price: 119.65, description: "40 mm (1 1/2\") to 1 1/2\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "4452", price: 162.13, description: "40 mm (1 1/2\") Pipe to 1 1/2\" One-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "4431", price: 29.94, description: "Aluminum Adapter: 1 1/2\" Male NPT to 1 1/2\" Male NPT", category: "Connectors" },
  { item: "4419", price: 102.14, description: "40 mm (1 1/2\") to 1 1/2\" Female NPT Adapter", category: "Connectors" },
  { item: "4417", price: 68.10, description: "40 mm (1 1/2\") to 1 1/2\" Male NPT Adapter", category: "Connectors" },
  { item: "4415", price: 85.13, description: "40 mm (1 1/2\") to 1 1/2\" Male NPT Elbow", category: "Connectors" },
  { item: "4413", price: 85.13, description: "40 mm (1 1/2\") to 1 1/2\" Female NPT Elbow", category: "Connectors" },
  { item: "4352", price: 177.70, description: "40 mm (1 1/2\") Pipe to 1 1/2\" Male NPT Ball Valve (Locking)", category: "Valves" },
  { item: "4317", price: 68.10, description: "40 mm (1 1/2\") to 1 1/4\" Male NPT Adapter", category: "Connectors" },
  { item: "4284", price: 8.11, description: "1/4\" Male NPT Automotive Nipple", category: "Tools" },
  { item: "4221", price: 68.10, description: "40 mm to 25 mm (1 1/2\" to 1\") Reducing Connector", category: "Connectors" },
  { item: "4217", price: 102.14, description: "40 mm (1 1/2\") to 1\" Male NPT Adapter", category: "Connectors" },
  { item: "4210", price: 54.48, description: "40 mm to 25 mm (1 1/2\" to 1\") Quick Drop", category: "Connectors" },
  { item: "4207", price: 129.38, description: "40 mm to 25 mm (1 1/2\" to 1\") Reducing Tee", category: "Connectors" },
  { item: "4184", price: 8.11, description: "1/4\" Male NPT Industrial (ISO B) Nipple", category: "Tools" },
  { item: "4155", price: 408.57, description: "40 mm (1 1/2\") 30° Rubber Flex Hose (L=53\"): Blue", category: "Flexible hoses" },
  { item: "4122", price: 10.22, description: "40 mm (1 1/2\") Metal Pipe Hanger", category: "Accessories" },
  { item: "4111", price: 61.29, description: "40 mm to 3/4\" Female NPT Quick Drop", category: "Connectors" },
  { item: "4110", price: 51.08, description: "40 mm to 20 mm (1 1/2\" to 3/4\") Quick Drop", category: "Connectors" },
  { item: "4073", price: 163.43, description: "1 1/2\" NPT Double Female Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "4062", price: 136.19, description: "40 mm (1 1/2\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "4061", price: 136.19, description: "40 mm (1 1/2\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "4055", price: 255.10, description: "40 mm (1 1/2\") Rubber Flex Hose (L=25\"): Blue", category: "Flexible hoses" },
  { item: "4052", price: 162.13, description: "40 mm (1 1/2\") Pipe Quick Connect Ball Valve (Locking)", category: "Valves" },
  { item: "4022", price: 5.11, description: "40 mm (1 1/2\") Pipe Clip", category: "Accessories" },
  { item: "4011", price: 61.29, description: "40 mm to 1/2\" Female NPT Quick Drop", category: "Connectors" },
  { item: "4006", price: 54.48, description: "40 mm (1 1/2\") End Cap", category: "Connectors" },
  { item: "4005", price: 102.40, description: "40 mm (1 1/2\") Equal Tee", category: "Connectors" },
  { item: "4004", price: 88.52, description: "40 mm (1 1/2\") Equal 45° Elbow", category: "Connectors" },
  { item: "4003", price: 78.32, description: "40 mm (1 1/2\") Equal 90° Elbow", category: "Connectors" },
  { item: "4002", price: 40.86, description: "40 mm (1 1/2\") Equal Union Connector", category: "Connectors" },
  { item: "4000", price: 136.19, description: "40 mm (1 1/2\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "2844", price: 6160.99, description: "Tools Portable Lugging Machine Only (No Jaw Sets)", category: "Tools" },
  { item: "2552", price: 140.08, description: "25 mm (1\") Pipe to 1/2\" Angled 2-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "2452", price: 140.08, description: "25 mm (1\") Pipe to 1/2\" One-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "2352", price: 127.58, description: "25 mm (1\") Pipe to 1\" Male NPT Ball Valve (Locking)", category: "Valves" },
  { item: "2279", price: 28.72, description: "25 mm (1\") ANSI Flange to 1\" Female NPT (Cast Iron) (Bolts and Gasket Included)", category: "Flange connectors" },
  { item: "2270", price: 69.41, description: "25 mm (1\") to 1\" FNPT Stainless Steel Flange", category: "Flange connectors" },
  { item: "2252", price: 127.58, description: "25 mm (1\") Pipe to 1\" One-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "2231", price: 22.43, description: "Aluminum Adapter: 1\" Male NPT to 1\" Male NPT", category: "Connectors" },
  { item: "2219", price: 51.08, description: "25 mm (1\") to 1\" Female NPT Adapter", category: "Connectors" },
  { item: "2217", price: 40.86, description: "25 mm (1\") to 1\" Male NPT Adapter", category: "Connectors" },
  { item: "2215", price: 51.08, description: "25 mm (1\") to 1\" Male NPT Elbow", category: "Connectors" },
  { item: "2213", price: 51.08, description: "25 mm (1\") to 1\" Female NPT Elbow", category: "Connectors" },
  { item: "2210", price: 40.86, description: "25 mm to 25 mm (1\" to 1\") Quick Drop", category: "Connectors" },
  { item: "2152", price: 182.88, description: "25 mm (1\") Pipe to 1/2\" Two-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "2123", price: 76.60, description: "25 mm Non-valved Angled One-Port Female Wall Bracket", category: "Valves" },
  { item: "2121", price: 45.12, description: "25 mm to 20 mm (1\" to 3/4\") Reducing Connector", category: "Connectors" },
  { item: "2117", price: 40.86, description: "25 mm (1\") to 3/4\" Male NPT Adapter", category: "Connectors" },
  { item: "2110", price: 37.46, description: "25 mm to 20 mm (1\" to 3/4\") Quick Drop", category: "Connectors" },
  { item: "2107", price: 88.52, description: "25 mm to 20 mm (1\" to 3/4\") Reducing Tee", category: "Connectors" },
  { item: "2073", price: 61.29, description: "1\" NPT Double Female Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "2062", price: 85.13, description: "25 mm (1\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "2061", price: 85.13, description: "25 mm (1\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "2055", price: 204.29, description: "25 mm (1\") Rubber Flex Hose (L=43\"): Blue", category: "Flexible hoses" },
  { item: "2052", price: 151.99, description: "25 mm (1\") Quick Connect Locking Valve", category: "Valves" },
  { item: "2023", price: 91.93, description: "25 mm Non-valved Angled Two-Port Female Wall Bracket", category: "Valves" },
  { item: "2022", price: 3.75, description: "25 mm (1\") Pipe Clip", category: "Accessories" },
  { item: "2019", price: 61.29, description: "25 mm (1\") to 1/2\" Female NPT Adapter", category: "Connectors" },
  { item: "2017", price: 40.86, description: "25 mm (1\") to 1/2\" Male NPT Adapter", category: "Connectors" },
  { item: "2015", price: 51.08, description: "25 mm (1\") to 1/2\" Male NPT Elbow", category: "Connectors" },
  { item: "2013", price: 51.08, description: "25 mm (1\") to 1/2\" Female NPT Elbow", category: "Connectors" },
  { item: "2011", price: 34.05, description: "25 mm (1\") to 1/2\" Female NPT Quick Drop", category: "Connectors" },
  { item: "2006", price: 34.05, description: "25 mm (1\") End Cap", category: "Connectors" },
  { item: "2005", price: 56.18, description: "25 mm (1\") Equal Tee", category: "Connectors" },
  { item: "2004", price: 39.50, description: "25 mm (1\") Equal 45° Elbow", category: "Connectors" },
  { item: "2003", price: 37.46, description: "25 mm (1\") Equal 90° Elbow", category: "Connectors" },
  { item: "2002", price: 27.24, description: "25 mm (1\") Equal Union Connector", category: "Connectors" },
  { item: "2000", price: 85.13, description: "25 mm (1\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "1844", price: 1945.57, description: "Tools Jaw Kit (Includes Master Jaw Head and All Jaw Sets)", category: "Tools" },
  { item: "1552", price: 132.26, description: "20 mm (3/4\") Pipe to 1/2\" Angled 2-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "1484", price: 25.94, description: "1/4\" Universal quick coupler (ISO 6150B / Automotive) to 1/2\" Male NPT", category: "Accessories" },
  { item: "1352", price: 106.32, description: "20 mm (3/4\") Pipe to 3/4\" Male NPT Ball Valve (Locking)", category: "Valves" },
  { item: "1273", price: 34.05, description: "3/4\" NPT Male to Female Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "1252", price: 106.32, description: "20 mm (3/4\") Pipe to 1/2\" One-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "1173", price: 34.05, description: "3/4\" NPT Male Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "1152", price: 133.58, description: "20 mm (3/4\") Pipe to 1/2\" Two-Port Female NPT Wall Bracket (With Locking Ball Valve)", category: "Valves" },
  { item: "1131", price: 22.43, description: "Aluminum Adapter: 3/4\" Male NPT to 3/4\" Male NPT", category: "Connectors" },
  { item: "1123", price: 61.29, description: "20 mm Non-valved Angled One-Port Female Wall Bracket", category: "Valves" },
  { item: "1119", price: 37.46, description: "20 mm (3/4\") to 3/4\" Female NPT Adapter", category: "Connectors" },
  { item: "1117", price: 44.27, description: "20 mm (3/4\") to 3/4\" Male NPT Adapter", category: "Connectors" },
  { item: "1115", price: 44.27, description: "20 mm (3/4\") to 3/4\" Male NPT Elbow", category: "Connectors" },
  { item: "1113", price: 40.86, description: "20 mm (3/4\") to 3/4\" Female NPT Elbow", category: "Connectors" },
  { item: "1073", price: 27.24, description: "1/2\" NPT Male Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "1062", price: 68.10, description: "20 mm (3/4\") Pipe (L=19'): Gray Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "1061", price: 68.10, description: "20 mm (3/4\") Pipe (L=19'): Green Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "1055", price: 204.29, description: "20 mm (3/4\") Rubber Flex Hose (L=43\"): Blue", category: "Flexible hoses" },
  { item: "1052", price: 107.25, description: "20 mm (3/4\") Quick Connect Locking Valve", category: "Valves" },
  { item: "1023", price: 67.42, description: "20 mm Non-valved Angled Two-Port Female Wall Bracket", category: "Valves" },
  { item: "1022", price: 3.41, description: "20 mm (3/4\") Pipe Clip", category: "Accessories" },
  { item: "1019", price: 37.46, description: "20 mm (3/4\") to 1/2\" Female NPT Adapter", category: "Connectors" },
  { item: "1017", price: 37.46, description: "20 mm (3/4\") to 1/2\" Male NPT Adapter", category: "Connectors" },
  { item: "1015", price: 44.27, description: "20 mm (3/4\") to 1/2\" Male NPT Elbow", category: "Connectors" },
  { item: "1013", price: 44.27, description: "20 mm (3/4\") to 1/2\" Female NPT Elbow", category: "Connectors" },
  { item: "1006", price: 44.27, description: "20 mm (3/4\") End Cap", category: "Connectors" },
  { item: "1005", price: 41.71, description: "20 mm (3/4\") Equal Tee", category: "Connectors" },
  { item: "1004", price: 44.27, description: "20 mm (3/4\") Equal 45° Elbow", category: "Connectors" },
  { item: "1003", price: 30.65, description: "20 mm (3/4\") Equal 90° Elbow", category: "Connectors" },
  { item: "1002", price: 20.43, description: "20 mm (3/4\") Equal Union Connector", category: "Connectors" },
  { item: "1000", price: 68.10, description: "20 mm (3/4\") Pipe (L=19'): Blue Aluminum", category: "Rigid Aluminum Pipe" },
  { item: "0973", price: 324.26, description: "Tools Manual Water Drain Valve (Locking)", category: "Tools" },
  { item: "3884", price: 32.60, description: "1/4\" Universal Quick Coupler Body (ISO 6150B & Automotive) to 1/4\" Female NPT", category: "Accessories" },
  { item: "0971", price: 498.46, description: "150 mm (6\") to 125 mm (5\" Flange size) Reducing Alum. Flange", category: "Flange connectors" },
  { item: "0883", price: 113.49, description: "Two 1/2\" Female NPT Inlets to Five Port 3/8\" Female NPT Manifold", category: "Accessories" },
  { item: "0873", price: 629.07, description: "Tools Electronic Water Drain Valve (Locking)", category: "Tools" },
  { item: "0871", price: 420.24, description: "100 mm (4\") to 125 mm (5\" Flange size) Reducing Alum. Flange", category: "Flange connectors" },
  { item: "0844", price: 7782.30, description: "Tools Portable Lugging Machine for 63", category: "Tools" },
  { item: "0843", price: 64.85, description: "22 mm Hole Saw Bit for 40 mm (1 1/2\") Quick Drops", category: "Accessories" },
  { item: "0783", price: 81.07, description: "1/2\" Male NPT to Four Port 1/2\" Female NPT Manifold", category: "Accessories" },
  { item: "0771", price: 408.57, description: "80 mm (3\") to 125 mm (5\" Flange size) Reducing Alum. Flange", category: "Flange connectors" },
  { item: "0743", price: 64.85, description: "16 mm Hole Saw Bit for 25 mm (1\") Quick Drops", category: "Accessories" },
  { item: "0643", price: 81.07, description: "Drill Arbor & Pilot Bit for 32 mm - 152 mm Hole Saw Bits", category: "Tools" },
  { item: "0543", price: 81.07, description: "51 mm Hole Saw Bit for 150 mm to 200 mm (4\" to 8\") Pipe", category: "Tools" },
  { item: "0443", price: 81.07, description: "38 mm Hole Saw Bit for 100 mm to 200 mm (4\" to 8\") Pipe", category: "Tools" },
  { item: "0383", price: 61.61, description: "1/2\" Male NPT to Three Port 1/2\" Female NPT Manifold", category: "Accessories" },
  { item: "0344", price: 6791.82, description: "63 mm (2 1/2\") - 200 mm (8\") Electric Pipe Cutter", category: "Tools" },
  { item: "0343", price: 64.85, description: "25 mm Hole Saw Bit for 63 mm to 200 mm (2 1/2\" to 8\") Pipe", category: "Tools" },
  { item: "0340", price: 50.49, description: "Pipe cutter blade for PN 0140", category: "Tools" },
  { item: "0283", price: 55.12, description: "1/2\" Male NPT to Two Port 1/2\" Female NPT Manifold", category: "Accessories" },
  { item: "0273", price: 32.43, description: "1/2\" NPT Male to Female Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "0243", price: 64.85, description: "Drill Arbor & Pilot Bit for 14 mm - 30 mm Hole Saw Bits", category: "Tools" },
  { item: "0240", price: 50.49, description: "Pipe cutter blade for PN 0040", category: "Tools" },
  { item: "0227", price: 18.81, description: "Unistrud nut, 3/8in - 16 Threaded Rod Port", category: "Accessories" },
  { item: "0173", price: 32.43, description: "3/4\" NPT Double Female Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "0146", price: 1259.49, description: "AIRpipe Demo Case", category: "Tools" },
  { item: "0141", price: 210.77, description: "20 mm - 50 mm (3/4\" - 2\") Aluminum Pipe Deburrer", category: "Tools" },
  { item: "0140", price: 740.67, description: "40 mm - 100 mm (1 1/2\" - 4\") Aluminum Pipe Cutter", category: "Tools" },
  { item: "0127", price: 7.13, description: "Spacer for 40 mm, 50 mm, & 63 mm", category: "Accessories" },
  { item: "0073", price: 25.94, description: "1/2\" NPT Double Female Nickel Plated Locking Ball Valve", category: "Valves" },
  { item: "0045", price: 2163.52, description: "AIRpipe Tool Kit", category: "Tools" },
  { item: "0044", price: 53.87, description: "Pipe Insertion Depth Gauge", category: "Tools" },
  { item: "0042", price: 38.91, description: "20 mm - 200 mm (3/4\" - 8\") Hole Deburrer", category: "Tools" },
  { item: "0040", price: 269.33, description: "20 mm - 63 mm (3/4\" - 2 1/2\") Aluminum Pipe Cutter", category: "Tools" },
  { item: "0012", price: 10.22, description: "25 mm (1\") O-Ring Kit (Pack of 10)", category: "Accessories" },
];

export async function seedProductCategories(): Promise<void> {
  log.info('Checking AIRpipe category');

  const [existing] = await db
    .select()
    .from(productCategories)
    .where(eq(productCategories.slug, "airpipe"))
    .limit(1);

  if (!existing) {
    await db.insert(productCategories).values({
      name: "Tubería AIRpipe",
      slug: "airpipe",
      description: "Sistema de tubería de aluminio para aire comprimido - Lista de Precios 2026",
      icon: "pipe",
      customFields: [
        { name: "nominal_diameter_mm", label: "Diámetro Nominal (mm)", type: "number", required: false },
        { name: "nominal_diameter_inches", label: "Diámetro Nominal (pulg)", type: "text", required: false },
      ],
      sortOrder: 1,
      isActive: true,
    });
    log.info('AIRpipe category created');
  } else {
    log.info('AIRpipe category already exists');
  }
}

export async function seedProducts(): Promise<{ created: number; updated: number; skipped: number }> {
  log.info('Starting AIRpipe 2026 product seed');

  let created = 0;
  let updated = 0;
  let skipped = 0;

  const [airpipeCategory] = await db
    .select()
    .from(productCategories)
    .where(eq(productCategories.slug, "airpipe"))
    .limit(1);

  const categoryId = airpipeCategory?.id || null;

  for (const product of AIRPIPE_PRODUCTS_2026) {
    try {
      const itemCode = padItemCode(product.item);
      const diameterInfo = extractDiameterInfo(product.description);
      
      const [existing] = await db
        .select()
        .from(products)
        .where(eq(products.itemCode, itemCode))
        .limit(1);

      if (existing) {
        const existingPrice = parseFloat(existing.listPriceUsd);
        if (Math.abs(existingPrice - product.price) > 0.01 || !existing.categoryId) {
          await db
            .update(products)
            .set({
              description: product.description,
              listPriceUsd: product.price.toFixed(2),
              category: product.category,
              categoryId: categoryId,
              nominalDiameterMm: diameterInfo.mm,
              nominalDiameterInches: diameterInfo.inches,
              updatedAt: new Date(),
            })
            .where(eq(products.itemCode, itemCode));
          updated++;
        } else {
          skipped++;
        }
      } else {
        await db.insert(products).values({
          itemCode: itemCode,
          description: product.description,
          category: product.category,
          nominalDiameterMm: diameterInfo.mm,
          nominalDiameterInches: diameterInfo.inches,
          listPriceUsd: product.price.toFixed(2),
          isActive: true,
          categoryId: categoryId,
          customData: {},
        });
        created++;
      }
    } catch (error) {
      log.error({ err: error, item: product.item }, 'Error seeding product');
    }
  }

  log.info({ created, updated, skipped }, 'AIRpipe 2026 product seed completed');
  return { created, updated, skipped };
}

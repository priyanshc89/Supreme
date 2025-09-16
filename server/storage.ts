import { type User, type InsertUser, type Product, type InsertProduct, users, products } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Product methods
  getAllProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
}

// Database connection
const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

export class DatabaseStorage implements IStorage {
  constructor() {
    // Initialize with default admin user and sample products
    this.initializeDefaults();
  }

  private async initializeDefaults() {
    // Check if admin user exists, if not create it
    try {
      const existingAdmin = await this.getUserByUsername("admin");
      if (!existingAdmin) {
        await this.initializeDefaultAdmin();
      }

      // Check if products exist, if not create them
      const existingProducts = await this.getAllProducts();
      if (existingProducts.length === 0) {
        await this.initializeSampleProducts();
      }
    } catch (error) {
      console.error("Error initializing defaults:", error);
    }
  }

  private async initializeDefaultAdmin() {
    // Create default admin user with hashed password
    const hashedPassword = await bcrypt.hash("password", 10);
    await db.insert(users).values({
      username: "admin",
      password: hashedPassword,
      isAdmin: true
    });
  }

  private async initializeSampleProducts() {
    const sampleProducts: InsertProduct[] = [
      {
        name: "Premium School Uniform Fabric",
        description: "High-quality, durable fabric perfect for school uniforms. Available in navy blue and white with excellent color retention and wrinkle resistance.",
        price: 450,
        category: "School Uniforms",
        image: "/generated_images/School_uniform_fabric_samples_bdf2889f.png"
      },
      {
        name: "Security Guard Uniform Material",
        description: "Professional-grade fabric for security personnel. Tough, reliable, and maintains professional appearance even after extensive use.",
        price: 520,
        category: "Security Uniforms",
        image: "/generated_images/Security_uniform_fabric_collection_a6e53df7.png"
      },
      {
        name: "Corporate Staff Uniform Fabric",
        description: "Elegant fabric for corporate and staff uniforms. Perfect blend of comfort and professionalism for office environments.",
        price: 480,
        category: "Staff Uniforms",
        image: "/generated_images/Staff_uniform_fabric_samples_1370191d.png"
      },
      {
        name: "Executive School Blazer Material",
        description: "Premium blazer fabric for school formal wear. Sophisticated finish with excellent drape and durability.",
        price: 650,
        category: "School Uniforms",
        image: "/generated_images/School_uniform_fabric_samples_bdf2889f.png"
      },
      {
        name: "Hospital Staff Uniform Fabric",
        description: "Medical-grade uniform fabric. Easy to clean, comfortable, and maintains color after multiple washes.",
        price: 380,
        category: "Staff Uniforms",
        image: "/generated_images/Staff_uniform_fabric_samples_1370191d.png"
      },
      {
        name: "Security Officer Formal Fabric",
        description: "High-end fabric for senior security officers. Professional appearance with superior durability and comfort.",
        price: 580,
        category: "Security Uniforms",
        image: "/generated_images/Security_uniform_fabric_collection_a6e53df7.png"
      }
    ];

    await db.insert(products).values(sampleProducts);
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // Hash password before storing
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    
    const result = await db.insert(users).values({
      username: insertUser.username,
      password: hashedPassword,
      isAdmin: false  // Default to false for security, admins created manually
    }).returning();
    
    return result[0];
  }

  async getAllProducts(): Promise<Product[]> {
    const result = await db.select().from(products);
    return result;
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const result = await db.select().from(products).where(eq(products.id, id));
    return result[0];
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const result = await db.insert(products).values({
      ...insertProduct,
      image: insertProduct.image || null
    }).returning();
    
    return result[0];
  }

  async updateProduct(id: string, updateData: Partial<InsertProduct>): Promise<Product | undefined> {
    const result = await db.update(products)
      .set(updateData)
      .where(eq(products.id, id))
      .returning();
    
    return result[0];
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products)
      .where(eq(products.id, id))
      .returning();
    
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();

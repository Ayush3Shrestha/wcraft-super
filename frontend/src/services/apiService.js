import { getAdminToken, clearAdminSession } from "./adminAuth";

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8081/api";

// Base URL of the backend itself, for uploaded images (/uploads/...)
export const SERVER_URL = API_BASE_URL.replace(/\/api\/?$/, "");

class ApiService {
  // Helper method for making API calls
  static async makeRequest(endpoint, options = {}) {
    try {
      const url = `${API_BASE_URL}${endpoint}`;
      const token = getAdminToken();
      const isFormData = options.body instanceof FormData;
      const config = {
        ...options,
        headers: {
          // Let the browser set the multipart boundary for FormData
          ...(isFormData ? {} : { "Content-Type": "application/json" }),
          // Required by the API's CSRF check on write requests
          "X-Requested-With": "XMLHttpRequest",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      };

      const response = await fetch(url, config);

      // Admin session expired or was revoked
      if (response.status === 401 && token) {
        clearAdminSession();
      }

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ message: "Network error" }));
        const error = new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
        error.status = response.status;
        error.details = errorData.errors;
        throw error;
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      throw error;
    }
  }

  // Product API methods
  static async getAllProducts(filters = {}) {
    const params = new URLSearchParams();

    // Add filtering parameters
    if (filters.category) params.append("category", filters.category);
    if (filters.categoryName)
      params.append("categoryName", filters.categoryName);
    if (filters.materialType) params.append("materialType", filters.materialType);
    if (filters.search) params.append("search", filters.search);
    if (filters.sort) params.append("sort", filters.sort);
    if (filters.minPrice) params.append("minPrice", filters.minPrice);
    if (filters.maxPrice) params.append("maxPrice", filters.maxPrice);
    // Hidden products are only returned when asked for (admin panel)
    if (filters.includeInactive) params.append("includeInactive", "true");
    // Only products marked as featured (home page)
    if (filters.featured) params.append("featured", "true");
    // Height bucket in inches: "0-4", "4-8", "8-12" or "12+"
    if (filters.height) params.append("height", filters.height);
    if (filters.limit) params.append("limit", filters.limit);
    if (filters.page) params.append("page", filters.page);

    const queryString = params.toString();
    return this.makeRequest(`/products${queryString ? "?" + queryString : ""}`);
  }

  static async getProductsByCategory(categoryId, options = {}) {
    const params = new URLSearchParams();
    if (options.limit) params.append("limit", options.limit);
    if (options.page) params.append("page", options.page);

    const queryString = params.toString();
    return this.makeRequest(
      `/categories/${categoryId}/products${
        queryString ? "?" + queryString : ""
      }`
    );
  }

  // Includes a price hidden by "Price on request" (admin form)
  static async getAdminProduct(productId) {
    return this.makeRequest(`/admin/products/${productId}`);
  }

  static async getProductById(productId) {
    return this.makeRequest(`/products/${productId}`);
  }

  // Accepts FormData (with images) or a plain object
  static async createProduct(productData) {
    return this.makeRequest("/products", {
      method: "POST",
      body:
        productData instanceof FormData
          ? productData
          : JSON.stringify(productData),
    });
  }

  // Accepts FormData (with images) or a plain object
  static async updateProduct(productId, productData) {
    return this.makeRequest(`/products/${productId}`, {
      method: "PUT",
      body:
        productData instanceof FormData
          ? productData
          : JSON.stringify(productData),
    });
  }

  static async deleteProduct(productId) {
    return this.makeRequest(`/products/${productId}`, {
      method: "DELETE",
    });
  }

  // Category API methods
  // includeInactive: count hidden products too (admin panel)
  static async getAllCategories(includeProductCount = false, { includeInactive = false } = {}) {
    const params = new URLSearchParams();
    if (includeProductCount) params.append("includeProductCount", "true");
    if (includeInactive) params.append("includeInactive", "true");
    const query = params.toString();
    return this.makeRequest(`/categories${query ? "?" + query : ""}`);
  }

  static async getCategoryById(categoryId) {
    return this.makeRequest(`/categories/${categoryId}`);
  }

  static async getCategoryProductSchema(categoryId) {
    return this.makeRequest(`/categories/${categoryId}/schema`);
  }

  // Accepts FormData (with an image file) or a plain object
  static async createCategory(categoryData) {
    return this.makeRequest("/categories", {
      method: "POST",
      body:
        categoryData instanceof FormData
          ? categoryData
          : JSON.stringify(categoryData),
    });
  }

  static async updateCategory(categoryId, categoryData) {
    return this.makeRequest(`/categories/${categoryId}`, {
      method: "PUT",
      body:
        categoryData instanceof FormData
          ? categoryData
          : JSON.stringify(categoryData),
    });
  }

  static async deleteCategory(categoryId) {
    return this.makeRequest(`/categories/${categoryId}`, {
      method: "DELETE",
    });
  }

  // Blog API methods
  static blogQuery(filters = {}) {
    const params = new URLSearchParams();
    ["topic", "search", "status", "page", "limit"].forEach((key) => {
      if (filters[key]) params.append(key, filters[key]);
    });
    if (filters.featured) params.append("featured", "true");
    const query = params.toString();
    return query ? `?${query}` : "";
  }

  // Published posts (shop)
  static async getBlogPosts(filters = {}) {
    return this.makeRequest(`/blogs${this.blogQuery(filters)}`);
  }

  static async getBlogTopics() {
    return this.makeRequest("/blogs/topics");
  }

  static async getBlogPost(slug) {
    return this.makeRequest(`/blogs/${encodeURIComponent(slug)}`);
  }

  // All posts including drafts (admin)
  static async getAdminBlogPosts(filters = {}) {
    return this.makeRequest(`/admin/blogs${this.blogQuery(filters)}`);
  }

  static async getAdminBlogPost(postId) {
    return this.makeRequest(`/admin/blogs/${postId}`);
  }

  static async createBlogPost(formData) {
    return this.makeRequest("/blogs", { method: "POST", body: formData });
  }

  static async updateBlogPost(postId, formData) {
    return this.makeRequest(`/blogs/${postId}`, { method: "PUT", body: formData });
  }

  static async deleteBlogPost(postId) {
    return this.makeRequest(`/blogs/${postId}`, { method: "DELETE" });
  }

  // Customer API methods (admin)
  static async getCustomers(filters = {}) {
    const params = new URLSearchParams();
    ["search", "sort", "page", "limit"].forEach((key) => {
      if (filters[key]) params.append(key, filters[key]);
    });
    const query = params.toString();
    return this.makeRequest(`/admin/customers${query ? `?${query}` : ""}`);
  }

  static async getCustomer(customerId) {
    return this.makeRequest(`/admin/customers/${customerId}`);
  }

  static async updateCustomerNotes(customerId, notes) {
    return this.makeRequest(`/admin/customers/${customerId}/notes`, {
      method: "PUT",
      body: JSON.stringify({ notes }),
    });
  }

  // Announcement API methods (the bar above the navbar)
  static async getAnnouncements() {
    return this.makeRequest("/announcements");
  }

  static async getAdminAnnouncements() {
    return this.makeRequest("/admin/announcements");
  }

  static async createAnnouncement(text) {
    return this.makeRequest("/announcements", { method: "POST", body: JSON.stringify({ text }) });
  }

  static async updateAnnouncement(id, changes) {
    return this.makeRequest(`/announcements/${id}`, { method: "PUT", body: JSON.stringify(changes) });
  }

  static async reorderAnnouncements(ids) {
    return this.makeRequest("/announcements/reorder", { method: "PUT", body: JSON.stringify({ ids }) });
  }

  static async deleteAnnouncement(id) {
    return this.makeRequest(`/announcements/${id}`, { method: "DELETE" });
  }

  // Admin account
  static async changeAdminPassword(currentPassword, newPassword) {
    return this.makeRequest("/admin/password", { method: "PUT", body: JSON.stringify({ currentPassword, newPassword }) });
  }

  // WhatsApp order bot (admin)
  static async getWhatsAppStatus() {
    return this.makeRequest("/admin/whatsapp");
  }

  static async reconnectWhatsApp() {
    return this.makeRequest("/admin/whatsapp/reconnect", { method: "POST" });
  }

  static async unlinkWhatsApp() {
    return this.makeRequest("/admin/whatsapp/unlink", { method: "POST" });
  }

  static async saveWhatsAppRecipients(recipients) {
    return this.makeRequest("/admin/whatsapp/recipients", { method: "PUT", body: JSON.stringify({ recipients }) });
  }

  static async testWhatsAppAlert() {
    return this.makeRequest("/admin/whatsapp/test", { method: "POST" });
  }

  // Home and about page photos (admin)
  static async updateSiteImage(slot, formData) {
    return this.makeRequest(`/admin/site-images/${slot}`, { method: "PUT", body: formData });
  }

  static async resetSiteImage(slot) {
    return this.makeRequest(`/admin/site-images/${slot}`, { method: "DELETE" });
  }

  // Product review API methods
  static async getProductReviews(productId, { page = 1, limit = 10 } = {}) {
    return this.makeRequest(`/products/${productId}/reviews?page=${page}&limit=${limit}`);
  }

  static async createProductReview(productId, review) {
    return this.makeRequest(`/products/${productId}/reviews`, { method: "POST", body: JSON.stringify(review) });
  }

  static async getAdminReviews(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v !== "" && v != null && params.append(k, v));
    return this.makeRequest(`/admin/reviews?${params}`);
  }

  static async createAdminReview(review) {
    return this.makeRequest("/admin/reviews", { method: "POST", body: JSON.stringify(review) });
  }

  static async updateAdminReview(id, changes) {
    return this.makeRequest(`/admin/reviews/${id}`, { method: "PATCH", body: JSON.stringify(changes) });
  }

  static async deleteAdminReview(id) {
    return this.makeRequest(`/admin/reviews/${id}`, { method: "DELETE" });
  }

  // Testimonial API methods
  static async getTestimonials() {
    return this.makeRequest("/testimonials");
  }

  static async getAdminTestimonials() {
    return this.makeRequest("/admin/testimonials");
  }

  static async getAdminTestimonial(id) {
    return this.makeRequest(`/admin/testimonials/${id}`);
  }

  static async createTestimonial(formData) {
    return this.makeRequest("/testimonials", { method: "POST", body: formData });
  }

  static async updateTestimonial(id, formData) {
    return this.makeRequest(`/testimonials/${id}`, { method: "PUT", body: formData });
  }

  static async deleteTestimonial(id) {
    return this.makeRequest(`/testimonials/${id}`, { method: "DELETE" });
  }

  // Silver Price API methods
  static async getTodaysSilverPrice() {
    return this.makeRequest("/silver/today");
  }

  static async getSilverPriceHistory(params = {}) {
    const queryParams = new URLSearchParams();
    if (params.limit) queryParams.append("limit", params.limit);
    if (params.page) queryParams.append("page", params.page);

    const queryString = queryParams.toString();
    return this.makeRequest(
      `/silver/history${queryString ? "?" + queryString : ""}`
    );
  }

  static async manualSilverPriceScrape() {
    return this.makeRequest("/silver/update", {
      method: "POST",
    });
  }
  // Gold Price API methods
  static async getTodaysGoldPrice() {
    return this.makeRequest("/gold/today");
  }

  static async getGoldPriceHistory(params = {}) {
    const queryParams = new URLSearchParams();
    if (params.limit) queryParams.append("limit", params.limit);
    if (params.page) queryParams.append("page", params.page);

    const queryString = queryParams.toString();
    return this.makeRequest(
      `/gold/history${queryString ? "?" + queryString : ""}`
    );
  }

  static async manualGoldPriceScrape() {
    return this.makeRequest("/gold/update", {
      method: "POST",
    });
  }

  // Order API methods
  static async createOrder(orderData) {
    return this.makeRequest("/orders", {
      method: "POST",
      body: JSON.stringify(orderData),
    });
  }

  static async getAllOrders(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.append("status", filters.status);
    if (filters.search) params.append("search", filters.search);
    if (filters.limit) params.append("limit", filters.limit);
    if (filters.page) params.append("page", filters.page);
    const queryString = params.toString();
    return this.makeRequest(`/orders${queryString ? "?" + queryString : ""}`);
  }

  static async updateOrder(orderId, orderData) {
    return this.makeRequest(`/orders/${orderId}`, {
      method: "PUT",
      body: JSON.stringify(orderData),
    });
  }

  static async deleteOrder(orderId) {
    return this.makeRequest(`/orders/${orderId}`, {
      method: "DELETE",
    });
  }

  static async getOrderById(orderId) {
    return this.makeRequest(`/orders/${orderId}`);
  }

  static async updateOrderStatus(orderId, status) {
    return this.makeRequest(`/orders/${orderId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  }

  // Admin API methods
  static async adminLogin(username, password) {
    return this.makeRequest("/admin/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  }

  static async initializeAdmin() {
    return this.makeRequest("/admin/init", {
      method: "POST",
    });
  }

  static async getAdminProfile() {
    return this.makeRequest("/admin/profile");
  }

  // Utility methods
  static async healthCheck() {
    return this.makeRequest("/health", {}, "http://localhost:8081");
  }

  // Helper method to calculate silver product price
  static calculateSilverProductPrice(product, currentSilverPrice) {
    if (!product.weightInTola || !product.makingCost) {
      return null;
    }

    return (currentSilverPrice + product.makingCost) * product.weightInTola;
  }

  // Cart API methods
  static async getCart(sessionId) {
    return this.makeRequest(`/cart/${sessionId}`);
  }

  // options: { customization, customSpecification } (the latter is
  // required for custom silver products)
  static async addToCart(sessionId, productId, quantity = 1, options = {}) {
    const { customization, customSpecification } =
      typeof options === "string" || options === null
        ? { customization: options }
        : options;
    return this.makeRequest(`/cart/${sessionId}/add`, {
      method: "POST",
      body: JSON.stringify({
        productId,
        quantity,
        customization: customization || undefined,
        customSpecification,
      }),
    });
  }

  // changes: { quantity, customization, customSpecification }; only the
  // keys given are updated
  static async updateCartItem(sessionId, itemId, changes = {}) {
    return this.makeRequest(`/cart/${sessionId}/item/${itemId}`, {
      method: "PUT",
      body: JSON.stringify(changes),
    });
  }

  static async removeFromCart(sessionId, itemId) {
    return this.makeRequest(`/cart/${sessionId}/item/${itemId}`, {
      method: "DELETE",
    });
  }

  static async clearCart(sessionId) {
    return this.makeRequest(`/cart/${sessionId}`, {
      method: "DELETE",
    });
  }

  // customerInfo: { name, phone, email, address, orderNotes }
  static async updateCustomerInfo(sessionId, customerInfo) {
    return this.makeRequest(`/cart/${sessionId}/customer`, {
      method: "PUT",
      body: JSON.stringify({
        customerName: customerInfo.name,
        customerPhone: customerInfo.phone,
        customerEmail: customerInfo.email,
        customerAddress: customerInfo.address,
        orderNotes: customerInfo.orderNotes,
      }),
    });
  }

  // Saves the cart as orders, empties it and returns { orderSummary }
  static async placeOrder(sessionId) {
    return this.makeRequest(`/cart/${sessionId}/checkout`, {
      method: "POST",
    });
  }

  static async generateCheckoutUrl(sessionId) {
    return this.makeRequest(`/cart/${sessionId}/checkout`, {
      method: "POST",
    });
  }

  // Helper method to generate session ID
  static generateSessionId() {
    return (
      "session_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9)
    );
  }

  // Helper method to get or create session ID
  static getSessionId() {
    let sessionId = localStorage.getItem("welcome_craft_session_id");
    if (!sessionId) {
      sessionId = this.generateSessionId();
      localStorage.setItem("welcome_craft_session_id", sessionId);
    }
    return sessionId;
  }

  // Helper method to generate WhatsApp order message
  static generateWhatsAppOrderMessage(product, customerDetails = {}) {
    const message = `Hi! I'd like to order:

📦 Product: ${product.title}
💰 Category: ${product.category?.name || "N/A"}
💵 Price: ${
      product.calculatedPrice
        ? `Rs. ${product.calculatedPrice}`
        : "Please quote"
    }

${customerDetails.name ? `👤 Name: ${customerDetails.name}` : ""}
${customerDetails.phone ? `📱 Phone: ${customerDetails.phone}` : ""}
${customerDetails.address ? `📍 Address: ${customerDetails.address}` : ""}

Please confirm availability and provide more details.

Thank you!`;

    return encodeURIComponent(message);
  }
}

export default ApiService;

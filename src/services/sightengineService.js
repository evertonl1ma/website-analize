const axios = require("axios");

class SightengineService {
  constructor() {
    this.apiUser = process.env.SIGHTENGINE_API_USER;
    this.apiSecret = process.env.SIGHTENGINE_API_SECRET;
    this.apiUrl = "https://api.sightengine.com/1.0/check.json";
  }

  async moderateImage(imageUrl) {
    if (!this.apiUser || !this.apiSecret) {
      throw new Error("SIGHTENGINE_API_USER and SIGHTENGINE_API_SECRET must be set in .env");
    }

    try {
      const response = await axios.get(this.apiUrl, {
        params: {
          url: imageUrl,
          models: "nudity,wad,gore,offensive", // Nudity, Weapons, Alcohol/Drugs, Gore, Offensive
          api_user: this.apiUser,
          api_secret: this.apiSecret,
        },
        timeout: 10000, // 10 seconds timeout
      });

      return response.data;
    } catch (error) {
      console.error("Erro ao moderar imagem com Sightengine:", error.message);
      if (error.response) {
        console.error("Dados do erro:", error.response.data);
        throw new Error(`Sightengine API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        throw new Error("Sightengine API Error: Nenhuma resposta recebida");
      } else {
        throw new Error(`Sightengine API Error: ${error.message}`);
      }
    }
  }
}

module.exports = SightengineService;


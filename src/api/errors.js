export class ApiError extends Error {
  constructor(message, response, options) {
    super(message, options);
    this.name = 'ApiError';
    this.response = response;
  }
}

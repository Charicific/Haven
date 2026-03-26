const request = require('supertest');
const app = require('../src/app');

describe('Core Backend Foundation Tests', () => {
  
  it('should return 200 OK for the health check', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success !== false).toBe(true);
    expect(res.body.status).toBe('ok');
  });

  describe('User Authentication Middleware', () => {
    it('should block access to /api/v1/users/me without an Authorization header', async () => {
      const res = await request(app).get('/api/v1/users/me');
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should block access with a malformed Bearer token', async () => {
      const res = await request(app)
        .post('/api/v1/users/register')
        .set('Authorization', 'Bearer invalid-token-123')
        .send({ full_name: 'John Doe' });
      
      // Firebase will reject the explicitly invalid token with a 403 Forbidden
      expect(res.statusCode).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Zod Validation (when mocked)', () => {
    const { validateRegistration } = require('../src/validators/userValidator');
    
    it('should reject registration if full_name is too short', () => {
      const req = { body: { full_name: 'J' } };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();

      validateRegistration(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR'
          })
        })
      );
      expect(next).not.toHaveBeenCalled();
    });

    it('should pass validation if payload is correct', () => {
      const req = { body: { full_name: 'John Doe', blood_type: 'O+' } };
      const res = {};
      const next = jest.fn();

      validateRegistration(req, res, next);
      
      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});

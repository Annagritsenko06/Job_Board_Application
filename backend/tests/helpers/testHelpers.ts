import { testSequelize } from '../setup/testDatabase';
import { User, Job, Company, Application } from '../../models';
import { mockUsers, mockJobs, mockCompanies, mockApplications } from '../mocks/mockData';

export class TestHelpers {
  static async createTestUser(userData?: any) {
    const user = await User.create({
      ...mockUsers[0],
      ...userData
    });
    return user;
  }

  static async createTestJob(jobData?: any) {
    const job = await Job.create({
      ...mockJobs[0],
      ...jobData
    });
    return job;
  }

  static async createTestCompany(companyData?: any) {
    const company = await Company.create({
      ...mockCompanies[0],
      ...companyData
    });
    return company;
  }

  static async createTestApplication(applicationData?: any) {
    const application = await Application.create({
      ...mockApplications[0],
      ...applicationData,
      status: (applicationData?.status || mockApplications[0].status) as any
    });
    return application;
  }

  static async createMultipleUsers(count: number) {
    const users = [];
    for (let i = 0; i < count; i++) {
      const user = await User.create({
        ...mockUsers[i % mockUsers.length],
        id: `user-${Date.now()}-${i}`,
        email: `testuser${Date.now()}-${i}@example.com`
      });
      users.push(user);
    }
    return users;
  }

  static async createMultipleJobs(count: number, recruiterId?: string) {
    const jobs = [];
    for (let i = 0; i < count; i++) {
      const job = await Job.create({
        ...mockJobs[i % mockJobs.length],
        id: `job-${Date.now()}-${i}`,
        title: `Test Job ${i + 1}`,
        recruiter_id: recruiterId || 'user-2'
      });
      jobs.push(job);
    }
    return jobs;
  }

  static async cleanupDatabase() {
    await testSequelize.sync({ force: true });
  }

  static async seedTestData() {
    await this.cleanupDatabase();
    
    // Create companies first
    const companies = await Promise.all(
      mockCompanies.map(company => Company.create(company))
    );

    // Create users
    const users = await Promise.all(
      mockUsers.map(user => User.create(user))
    );

    // Create jobs
    const jobs = await Promise.all(
      mockJobs.map(job => Job.create(job))
    );

    // Create applications
    const applications = await Promise.all(
      mockApplications.map(app => Application.create(app))
    );

    return {
      companies,
      users,
      jobs,
      applications
    };
  }

  static generateAuthToken(userId: string) {
    // Simple mock token for testing
    return `mock-jwt-token-${userId}`;
  }

  static generateMockRequest(overrides: any = {}) {
    return {
      body: {},
      params: {},
      query: {},
      user: null,
      cookies: {},
      headers: {},
      ...overrides
    };
  }

  static generateMockResponse() {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    res.send = jest.fn().mockReturnValue(res);
    res.cookie = jest.fn().mockReturnValue(res);
    res.clearCookie = jest.fn().mockReturnValue(res);
    return res;
  }

  static async createAuthenticatedUser(role: 'candidate' | 'recruiter' | 'employer' | 'admin' = 'candidate') {
    const userData = mockUsers.find(u => u.role === role) || mockUsers[0];
    const user = await this.createTestUser({
      ...userData,
      id: `user-${Date.now()}`,
      email: `${role}-${Date.now()}@example.com`
    });

    const token = this.generateAuthToken(user.id);
    
    return {
      user,
      token,
      cookies: { token },
      headers: {
        Cookie: `token=${token}`
      }
    };
  }

  static expectSuccessResponse(response: any, expectedData?: any) {
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true
      })
    );
    
    if (expectedData) {
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expectedData
        })
      );
    }
  }

  static expectErrorResponse(response: any, statusCode: number, errorMessage?: string) {
    expect(response.status).toHaveBeenCalledWith(statusCode);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false
      })
    );
    
    if (errorMessage) {
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining(errorMessage)
        })
      );
    }
  }

  static expectValidationError(response: any, field?: string) {
    this.expectErrorResponse(response, 400);
    
    if (field) {
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining(field)
        })
      );
    }
  }

  static expectUnauthorizedResponse(response: any) {
    this.expectErrorResponse(response, 401);
  }

  static expectForbiddenResponse(response: any) {
    this.expectErrorResponse(response, 403);
  }

  static expectNotFoundResponse(response: any) {
    this.expectErrorResponse(response, 404);
  }
}

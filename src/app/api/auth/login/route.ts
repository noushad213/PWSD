import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/auth/login - Authenticate user
// SQL: SELECT u.*, d.name as dept_name, d.id as dept_id, s.name as state_name
//      FROM users u LEFT JOIN departments d ON u.department_id = d.id
//      LEFT JOIN states_ut s ON d.state_id = s.id WHERE u.email = ?
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // SELECT user by email (uses UNIQUE index on email) with JOIN to department
    const user = await db.user.findUnique({
      where: { email },
      include: {
        department: {
          select: { id: true, name: true, state: { select: { name: true, code: true } } },
        },
      },
    });

    if (!user || user.password !== password) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Return user without password, but WITH department info
    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json({
      message: 'Login successful',
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

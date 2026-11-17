import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const { loginKey, password } = await request.json();

    if (!loginKey || !password) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập email/tên đăng nhập và mật khẩu!" },
        { status: 400 }
      );
    }

    const key = loginKey.trim().toLowerCase();

    // Find user
    const res = await query(
      "SELECT id, email, username, password_hash, avatar FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $1",
      [key]
    );

    if (res.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "Tài khoản hoặc email không tồn tại!" },
        { status: 401 }
      );
    }

    const dbUser = res.rows[0];

    // Check password
    const isMatch = await bcrypt.compare(password, dbUser.password_hash);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: "Mật khẩu không chính xác!" },
        { status: 401 }
      );
    }

    const user = {
      id: dbUser.id,
      email: dbUser.email,
      username: dbUser.username,
      avatar: dbUser.avatar || "⚡",
    };

    return NextResponse.json({
      success: true,
      message: "Đăng nhập thành công!",
      user,
    });
  } catch (error: any) {
    console.error("Login Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi đăng nhập" },
      { status: 500 }
    );
  }
}


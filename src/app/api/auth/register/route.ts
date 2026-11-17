import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const { email, username, password, avatar = "⚡" } = await request.json();

    if (!email || !username || !password) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập đầy đủ email, tên hiển thị và mật khẩu!" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: "Mật khẩu phải có ít nhất 6 ký tự!" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existing = await query("SELECT id FROM users WHERE email = $1 OR username = $2", [
      email.toLowerCase().trim(),
      username.trim(),
    ]);

    if (existing.rowCount && existing.rowCount > 0) {
      return NextResponse.json(
        { success: false, message: "Email hoặc tên người dùng này đã được đăng ký!" },
        { status: 409 }
      );
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userId = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // Insert user
    await query(
      "INSERT INTO users (id, email, username, password_hash, avatar) VALUES ($1, $2, $3, $4, $5)",
      [userId, email.toLowerCase().trim(), username.trim(), passwordHash, avatar]
    );

    const user = {
      id: userId,
      email: email.toLowerCase().trim(),
      username: username.trim(),
      avatar,
    };

    return NextResponse.json({
      success: true,
      message: "Đăng ký tài khoản thành công!",
      user,
    });
  } catch (error: any) {
    console.error("Register Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi tạo tài khoản" },
      { status: 500 }
    );
  }
}


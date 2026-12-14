import { createFileRoute } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { pageMeta } from "@/lib/page-meta";

const SESSION_KEY = "chloride_qms_main_session_v1";
const SHARED_PASSWORD = "12345678";

const CHLORIDE_LOGO_SRC = "/chloridelogo.jpg";
const QA_LOGO_SRC = "/qalogo.jpg";

type RoleType = "manager" | "supervisor" | "inspector";

type TeamMember = {
  username: string;
  email: string;
  name: string;
  title: string;
  role: RoleType;
  sap?: string;
};

type ActiveSession = TeamMember & {
  loggedInAt: string;
};

const TEAM_MEMBERS: TeamMember[] = [
  {
    username: "mohamed.ramadan",
    email: "mohamed.ramadan@chloride-qms.local",
    name: "محمد رمضان",
    title: "مدير الجودة",
    role: "manager",
  },
  {
    username: "abdelrahman.basyouni",
    email: "abdelrahman.basyouni@chloride-qms.local",
    name: "عبدالرحمن بسيوني",
    title: "مشرف عام الجودة",
    role: "supervisor",
  },
  {
    username: "mohamed.hatem",
    email: "mohamed.hatem@chloride-qms.local",
    name: "محمد حاتم",
    title: "مشرف الجودة",
    role: "supervisor",
  },
  {
    username: "ahmed.abdeen",
    email: "ahmed.abdeen@chloride-qms.local",
    name: "أحمد عابدين",
    title: "مشرف الجودة",
    role: "supervisor",
  },
  {
    username: "ibrahim.samy",
    email: "ibrahim.samy@chloride-qms.local",
    name: "إبراهيم سامي",
    title: "مشرف الجودة",
    role: "supervisor",
  },
  {
    sap: "179",
    username: "ragab.fadel",
    email: "ragab.fadel.179@chloride-qms.local",
    name: "رجب علي فضل",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1463",
    username: "ahmed.salem",
    email: "ahmed.salem.1463@chloride-qms.local",
    name: "أحمد سالم",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "125",
    username: "samy.nada",
    email: "samy.nada.125@chloride-qms.local",
    name: "سامي ندا",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "32",
    username: "yasser.sayed",
    email: "yasser.sayed.32@chloride-qms.local",
    name: "ياسر سيد",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1318",
    username: "mohamed.shenawy",
    email: "mohamed.shenawy.1318@chloride-qms.local",
    name: "محمد سعيد الشناوي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1289",
    username: "abdelaziz.mamdouh",
    email: "abdelaziz.mamdouh.1289@chloride-qms.local",
    name: "عبد العزيز ممدوح",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1277",
    username: "ahmed.belal",
    email: "ahmed.belal.1277@chloride-qms.local",
    name: "أحمد بلال عبد الجليل",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "103",
    username: "mohamed.taha",
    email: "mohamed.taha.103@chloride-qms.local",
    name: "محمد طه",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "210",
    username: "mostafa.ismail",
    email: "mostafa.ismail.210@chloride-qms.local",
    name: "مصطفى إسماعيل",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "237",
    username: "ayman.farouk",
    email: "ayman.farouk.237@chloride-qms.local",
    name: "أيمن فاروق",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "105",
    username: "wagih.moussa",
    email: "wagih.moussa.105@chloride-qms.local",
    name: "وجيه موسى",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1311",
    username: "mahmoud.alatfy",
    email: "mahmoud.alatfy.1311@chloride-qms.local",
    name: "محمود محمد العطفي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "117",
    username: "tarek.ahmed",
    email: "tarek.ahmed.117@chloride-qms.local",
    name: "طارق أحمد",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1319",
    username: "youssef.sayed",
    email: "youssef.sayed.1319@chloride-qms.local",
    name: "يوسف سيد",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "81",
    username: "saeed.abdelnaby",
    email: "saeed.abdelnaby.81@chloride-qms.local",
    name: "سعيد عبد النبي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "300",
    username: "hany.badry",
    email: "hany.badry.300@chloride-qms.local",
    name: "هاني بدري",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "1290",
    username: "mahmoud.zahran",
    email: "mahmoud.zahran.1290@chloride-qms.local",
    name: "محمود أحمد زهران",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "148",
    username: "mohamed.elshafei",
    email: "mohamed.elshafei.148@chloride-qms.local",
    name: "محمد الشافعي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "272",
    username: "mohamed.ali",
    email: "mohamed.ali.272@chloride-qms.local",
    name: "محمد علي",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {
    sap: "62",
    username: "maged.shaheen",
    email: "maged.shaheen.62@chloride-qms.local",
    name: "ماجد شاهين",
    title: "مفتش الجودة",
    role: "inspector",
  },
  {

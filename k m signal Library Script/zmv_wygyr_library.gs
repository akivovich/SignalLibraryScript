include "zmv_common_library.gs"

// The signals of the WYGYR family work by the route type (Main, Turn, Shunt).
// The signal lenses states are provided by the extensions (see ZmvExtesionFactory.CreateSet):
// UseMain, UseShunt, UseTurn, UseFrqs.

//#region ZmvWYGYRLibrary ==============================================================
class ZmvWYGYRLibrary isclass ZmvBaseLibrary
{
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWYGYR::"+method+":"+m_signal.GetName()+":"+s);
    }
	string GetSignalTypeId() { return "WYGYR"; }
};
//#endregion
//#region ZmvYWYRLibrary ===============================================================
class ZmvYWYRLibrary isclass ZmvBaseLibrary
{
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYWYR::"+method+":"+m_signal.GetName()+":"+s);
    }
	string GetSignalTypeId() { return "YWYR"; }
};
//#endregion
//#region ZmvYGYRLibrary ===============================================================
class ZmvYGYRLibrary isclass ZmvBaseLibrary
{
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYGYR::"+method+":"+m_signal.GetName()+":"+s);
    }
	string GetSignalTypeId() { return "YGYR"; }
};
//#endregion
//#region ZmvWYGRLibrary ===============================================================
class ZmvWYGRLibrary isclass ZmvBaseLibrary
{
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWYGR::"+method+":"+m_signal.GetName()+":"+s);
    }
	string GetSignalTypeId() { return "WYGR"; }
};
//#endregion
